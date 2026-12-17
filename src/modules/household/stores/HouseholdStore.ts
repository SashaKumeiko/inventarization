import { createStore, type StoreApi } from "zustand/vanilla";
import type { Household } from "../../../shared/entities/household.ts";
import type { Public } from "../../../shared/types/public.ts";
import type { HouseholdApi } from "../api/HouseholdApi.ts";
import type { HouseholdMapper } from "../mappers/HouseholdMapper.ts";
import type { HouseholdCreationService } from "../services/HouseholdCreationService.ts";
import type { HouseholdJoiningService } from "../services/HouseholdJoiningService.ts";
import type { HouseholdErrorKind } from "../types/householdError.ts";
import type { JoinStatus } from "../types/joinStatus.ts";
import type { RawDocument } from "../types/rawDocument.ts";
import { errorKind } from "../utils/errorKind.ts";

/** Скільки чекати відповіді сервера, перш ніж замість заставки показати помилку завантаження. */
const SERVER_ANSWER_TIMEOUT_MS = 10_000;

export interface HouseholdState {
  household: Household | null;
  /**
   * Профіль і домогосподарство ще не відомі. Разом із `loadError` — сервер не відповів вчасно.
   */
  loading: boolean;
  /** Офлайн-кеш не знає документа: щоб вирішити, потрібна відповідь сервера. */
  awaitingServer: boolean;
  loadError: HouseholdErrorKind | null;
  creating: boolean;
  createError: HouseholdErrorKind | null;
  joinStatus: JoinStatus;
}

const initialState: HouseholdState = {
  household: null,
  loading: true,
  awaitingServer: false,
  loadError: null,
  creating: false,
  createError: null,
  joinStatus: "input",
};

/** Стан профілю й поточного домогосподарства; підписки належать лише store (ADR-028). */
export class HouseholdStore {
  readonly #store = createStore<HouseholdState>()((): HouseholdState => initialState);
  readonly state: Pick<StoreApi<HouseholdState>, "getState" | "subscribe"> = this.#store;
  #unsubscribeProfile: (() => void) | null = null;
  #unsubscribeHousehold: (() => void) | null = null;
  #uid: string | null = null;
  #householdId: string | null = null;
  /** Останній знімок профілю — локальний запис batch, якого сервер ще не підтвердив. */
  #profilePending = false;
  /** Сервер підтвердив, що профілю немає; знімки з кешу без мережі цього не скасовують. */
  #profileMissing = false;
  /** Відлік очікування відповіді сервера; є, лише поки триває завантаження. */
  #answerTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly api: Public<HouseholdApi>;
  private readonly mapper: HouseholdMapper;
  private readonly creation: HouseholdCreationService;
  private readonly joining: HouseholdJoiningService;

  constructor(
    api: Public<HouseholdApi>,
    mapper: HouseholdMapper,
    creation: HouseholdCreationService,
    joining: HouseholdJoiningService,
  ) {
    this.api = api;
    this.mapper = mapper;
    this.creation = creation;
    this.joining = joining;
  }

  readonly start = (uid: string): void => {
    if (this.#uid === uid && this.#unsubscribeProfile) {
      return;
    }
    this.stopSubscriptions();
    this.#uid = uid;
    this.setLoadState(initialState);
    this.#unsubscribeProfile = this.api.subscribeProfile(
      uid,
      (snapshot): void => this.receiveProfile(uid, snapshot),
      (error: unknown): void => this.failLoad(uid, error),
    );
  };

  /** Повторна спроба після помилки завантаження: підписки з нуля для того самого користувача. */
  readonly retry = (): void => {
    const uid = this.#uid;
    if (!uid) {
      return;
    }
    this.stopSubscriptions();
    this.start(uid);
  };

  readonly createHousehold = async (displayName: string, name: string): Promise<void> => {
    const uid = this.#uid;
    if (!uid || this.#store.getState().creating) {
      return;
    }
    this.#store.setState({ creating: true, createError: null });
    let createError: HouseholdErrorKind | null = null;
    try {
      await this.creation.createHousehold(uid, displayName, name);
    } catch (error) {
      console.error(error);
      createError = errorKind(error);
    }
    if (uid === this.#uid) {
      this.#store.setState({ creating: false, createError });
    }
  };

  readonly joinHousehold = async (displayName: string, code: string): Promise<void> => {
    const uid = this.#uid;
    if (!uid || this.#store.getState().joinStatus === "checking") {
      return;
    }

    this.#store.setState({ joinStatus: "checking" });
    let joinStatus: JoinStatus;
    try {
      const joined = await this.joining.joinHousehold(uid, displayName, code);
      joinStatus = joined ? "success" : "notFound";
    } catch (error) {
      console.error(error);
      joinStatus = this.joinFailure(errorKind(error));
    }
    if (uid === this.#uid) {
      this.#store.setState({ joinStatus });
    }
  };

  readonly clearJoinStatus = (): void => {
    if (this.#store.getState().joinStatus !== "checking") {
      this.#store.setState({ joinStatus: "input" });
    }
  };

  readonly reset = (): void => {
    this.stopSubscriptions();
    this.#uid = null;
    this.#store.setState(initialState);
  };

  private receiveProfile(uid: string, snapshot: RawDocument): void {
    if (uid !== this.#uid) {
      return;
    }
    this.#profilePending = snapshot.hasPendingWrites;
    if (snapshot.raw === null) {
      this.unsubscribeHousehold();
      // Кеш не знає профілю — це ще не «профілю немає»: онбординг лише після відповіді сервера.
      this.#profileMissing ||= !snapshot.fromCache;
      this.setLoadState(
        this.#profileMissing
          ? { household: null, loading: false, awaitingServer: false, loadError: null }
          : { household: null, loading: true, awaitingServer: true },
      );
      return;
    }

    let householdId: string;
    try {
      householdId = this.mapper.toProfile(uid, snapshot.raw).householdId;
    } catch (error) {
      this.unsubscribeHousehold();
      this.showLoadError(error, { household: null });
      return;
    }
    if (this.#householdId === householdId && this.#unsubscribeHousehold) {
      return;
    }
    this.unsubscribeHousehold();
    if (this.#store.getState().household?.id !== householdId) {
      this.setLoadState({ household: null, loading: true, loadError: null });
    }
    this.subscribeHousehold(uid, householdId);
  }

  private subscribeHousehold(uid: string, householdId: string): void {
    const startedWhilePending = this.#profilePending;
    this.#householdId = householdId;
    this.#unsubscribeHousehold = this.api.subscribeHousehold(
      householdId,
      (snapshot): void => this.receiveHousehold(uid, householdId, snapshot),
      (error: unknown): void => this.failHousehold(uid, householdId, startedWhilePending, error),
    );
  }

  private receiveHousehold(uid: string, householdId: string, snapshot: RawDocument): void {
    if (uid !== this.#uid || householdId !== this.#householdId) {
      return;
    }
    if (snapshot.raw === null && snapshot.fromCache) {
      this.setLoadState({ loading: true, awaitingServer: true });
      return;
    }
    try {
      if (snapshot.raw === null) {
        throw new Error(`Документ households/${householdId} відсутній.`);
      }
      const household = this.mapper.toHousehold(householdId, snapshot.raw);
      this.setLoadState({ household, loading: false, awaitingServer: false, loadError: null });
    } catch (error) {
      this.showLoadError(error, { household: null });
    }
  }

  /**
   * Підписка, відкрита до підтвердження batch створення чи приєднання, може отримати від сервера
   * `permission-denied`: правила ще не бачать членства. Слухач тоді мертвий, тож його прибираємо,
   * а помилку не показуємо: підписуємося знову, щойно сервер підтвердить профіль.
   */
  private failHousehold(
    uid: string,
    householdId: string,
    startedWhilePending: boolean,
    error: unknown,
  ): void {
    if (uid !== this.#uid || householdId !== this.#householdId) {
      return;
    }
    this.unsubscribeHousehold();
    if (!startedWhilePending) {
      this.showLoadError(error, {});
    } else if (!this.#profilePending) {
      this.subscribeHousehold(uid, householdId);
    }
  }

  private failLoad(uid: string, error: unknown): void {
    if (uid === this.#uid) {
      this.showLoadError(error, {});
    }
  }

  /** Деталі (повідомлення Firebase чи Effect, адреси документів) — лише в консоль. */
  private showLoadError(error: unknown, state: Partial<HouseholdState>): void {
    console.error(error);
    this.setLoadState({
      ...state,
      loading: false,
      awaitingServer: false,
      loadError: errorKind(error),
    });
  }

  /**
   * Записує стан завантаження й веде відлік очікування: без нього заставка тривала б без кінця,
   * якщо сервер мовчить. Після помилки `loading` лишається `true`, тож пізня відповідь її прибирає.
   */
  private setLoadState(state: Partial<HouseholdState> & Pick<HouseholdState, "loading">): void {
    this.#store.setState(state);
    if (!state.loading) {
      this.stopAnswerTimer();
      return;
    }
    this.#answerTimer ??= setTimeout((): void => {
      this.#answerTimer = null;
      this.#store.setState({ loadError: "unknown" });
    }, SERVER_ANSWER_TIMEOUT_MS);
  }

  private stopAnswerTimer(): void {
    if (this.#answerTimer !== null) {
      clearTimeout(this.#answerTimer);
      this.#answerTimer = null;
    }
  }

  private joinFailure(kind: HouseholdErrorKind): JoinStatus {
    if (kind === "network") {
      return "offline";
    }
    return kind === "denied" ? "notFound" : "failed";
  }

  private unsubscribeHousehold(): void {
    this.#unsubscribeHousehold?.();
    this.#unsubscribeHousehold = null;
    this.#householdId = null;
  }

  private stopSubscriptions(): void {
    this.#unsubscribeProfile?.();
    this.#unsubscribeProfile = null;
    this.#profilePending = false;
    this.#profileMissing = false;
    this.stopAnswerTimer();
    this.unsubscribeHousehold();
  }
}
