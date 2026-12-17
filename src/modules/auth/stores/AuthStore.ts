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
}

const initialState: AuthState = {
  status: "loading",
  user: null,
  signingIn: false,
  signInError: null,
  signingOut: false,
  signOutFailed: false,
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
      this.#store.setState(
        user
          ? { status: "signedIn", user: this.mapper.toEntity(user) }
          : { status: "signedOut", user: null },
      );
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
    this.#store.setState({ signingIn: true, signInError: null });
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
    const succeeded = await this.api.signOut().then(
      (): boolean => true,
      (): boolean => false,
    );
    this.#store.setState({ signingOut: false, signOutFailed: !succeeded });
    return succeeded;
  };
}
