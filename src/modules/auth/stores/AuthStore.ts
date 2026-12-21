import { createStore, type StoreApi } from "zustand/vanilla";
import type { AuthUser } from "../../../shared/entities/authUser.ts";
import type { Public } from "../../../shared/types/public.ts";
import type { AuthApi } from "../api/AuthApi.ts";
import type { AuthMapper } from "../mappers/AuthMapper.ts";
import type { SignInError } from "../types/signInError.ts";

/**
 * `loading` — Firebase ще відновлює збережену сесію; `signedIn` — користувач увійшов
 * (`user` заповнено); `signedOut` — не увійшов.
 */
export type AuthStatus = "loading" | "signedIn" | "signedOut";

export interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  /** Вхід почався: сторінка переходить на Google. */
  signingIn: boolean;
  /**
   * Чому не вдалася остання спроба входу (зокрема та, з якою застосунок повернувся з Google);
   * `null` — помилки немає, зокрема якщо користувач скасував вхід.
   */
  signInError: SignInError | null;
  /** Вихід триває. */
  signingOut: boolean;
  /** Остання спроба виходу не вдалася. */
  signOutFailed: boolean;
  /**
   * Застосунок вийшов сам, бо сесія стала недійсною (AUTH-06); скидається новою спробою входу
   * і новим входом.
   */
  sessionEnded: boolean;
}

const initialState: AuthState = {
  status: "loading",
  user: null,
  signingIn: false,
  signInError: null,
  signingOut: false,
  signOutFailed: false,
  sessionEnded: false,
};

/**
 * Стан входу (ADR-028): дані — у Zustand, назовні лише читання (`state`), змінюють їх дії-методи.
 * Api й маппер передає корінь композиції в `app/` (ADR-027).
 */
export class AuthStore {
  readonly #store = createStore<AuthState>()((): AuthState => initialState);
  readonly state: Pick<StoreApi<AuthState>, "getState" | "subscribe"> = this.#store;
  /** Відписка від api, коли `start` уже підписався; рендер її не читає. */
  #unsubscribe: (() => void) | null = null;
  /** Вихід почав сам застосунок (`signOut`): `null` від api тоді очікуваний; рендер не читає. */
  #expectingSignOut = false;
  private readonly api: Public<AuthApi>;
  private readonly mapper: AuthMapper;

  constructor(api: Public<AuthApi>, mapper: AuthMapper) {
    this.api = api;
    this.mapper = mapper;
  }

  /**
   * Підписується на стан входу на весь час роботи застосунку і забирає помилку входу, з якою
   * застосунок повернувся з Google; повторний виклик нічого не робить. Викликається один раз
   * із `main.tsx`. Вихід прийде через ту саму підписку.
   */
  readonly start = (): void => {
    if (this.#unsubscribe) {
      return;
    }
    this.#unsubscribe = this.api.subscribe((user): void => {
      if (user) {
        this.#expectingSignOut = false;
        this.#store.setState({
          status: "signedIn",
          user: this.mapper.toEntity(user),
          sessionEnded: false,
        });
        void this.verifySession();
        return;
      }
      // Firebase вийшов сам (користувача вимкнено чи токен відкликано під час роботи), а не
      // застосунок: сесія завершилася.
      const unexpected = this.#store.getState().status === "signedIn" && !this.#expectingSignOut;
      this.#expectingSignOut = false;
      this.#store.setState((state): Partial<AuthState> => ({
        status: "signedOut",
        user: null,
        sessionEnded: state.sessionEnded || unexpected,
      }));
    });
    void this.api.completeRedirect().catch((error: unknown): void => {
      const signInError = this.mapper.toSignInError(error);
      // Нова спроба, почата раніше, ніж прийшла відповідь, важливіша за стару помилку.
      if (signInError && !this.#store.getState().signingIn) {
        this.#store.setState({ signInError });
      }
    });
  };

  /** Вхід через Google; повторне натискання, поки вхід триває, нічого не робить. Не кидає. */
  readonly signInWithGoogle = async (): Promise<void> => {
    if (this.#store.getState().signingIn) {
      return;
    }
    this.#store.setState({ signingIn: true, signInError: null, sessionEnded: false });
    // Скасування входу — `null`, а не помилка.
    const signInError = await this.api.signInWithGoogle().then(
      (): null => null,
      (error: unknown): SignInError | null => this.mapper.toSignInError(error),
    );
    this.#store.setState({ signingIn: false, signInError });
  };

  /**
   * Вихід з акаунта; `signedOut` прийде через підписку `start`. Не кидає: повертає, чи вдалося,
   * а невдачу записує в `signOutFailed`.
   */
  readonly signOut = async (): Promise<boolean> => {
    this.#store.setState({ signingOut: true, signOutFailed: false });
    const succeeded = await this.#signOutInApi();
    this.#store.setState({ signingOut: false, signOutFailed: !succeeded });
    return succeeded;
  };

  /**
   * Перевіряє, чи сесія ще дійсна (AUTH-06): після кожного входу (зокрема відновленого на старті)
   * і, з кореня композиції, коли повертається мережа. Недійсна — стан `signedOut` з
   * `sessionEnded` одразу (зв'язка в `app/` скидає модулі, як перед «Вийти»), потім вихід
   * в api. Мережа чи інша помилка — не вихід: застосунок працює офлайн, як раніше. Не кидає.
   */
  readonly verifySession = async (): Promise<void> => {
    const uid = this.#store.getState().user?.uid;
    if (!uid) {
      return;
    }
    const invalid = await this.api.verifySession().then(
      (): boolean => false,
      (error: unknown): boolean => this.mapper.isSessionInvalid(error),
    );
    // Відповідь для попереднього користувача нового не стосується.
    if (!invalid || this.#store.getState().user?.uid !== uid) {
      return;
    }
    this.#store.setState({ status: "signedOut", user: null, sessionEnded: true });
    await this.#signOutInApi();
  };

  /** Вихід в api: `null`, що прийде через підписку, — очікуваний. Повертає, чи вдалося. */
  #signOutInApi(): Promise<boolean> {
    this.#expectingSignOut = true;
    return this.api.signOut().then(
      (): boolean => true,
      (): boolean => {
        this.#expectingSignOut = false;
        return false;
      },
    );
  }
}
