import { createStore, type StoreApi } from "zustand/vanilla";
import type { Household } from "../../../shared/entities/household.ts";
import type { UserProfile } from "../../../shared/entities/userProfile.ts";
import type { Public } from "../../../shared/types/public.ts";
import type { HouseholdApi } from "../api/HouseholdApi.ts";
import type { HouseholdMapper } from "../mappers/HouseholdMapper.ts";
import type { HouseholdCreationService } from "../services/HouseholdCreationService.ts";
import type { HouseholdJoiningService } from "../services/HouseholdJoiningService.ts";
import type { JoinStatus } from "../types/joinStatus.ts";

export interface HouseholdState {
  uid: string | null;
  profile: UserProfile | null;
  household: Household | null;
  loading: boolean;
  creating: boolean;
  joinStatus: JoinStatus;
  error: string | null;
  loadError: string | null;
}

const initialState: HouseholdState = {
  uid: null,
  profile: null,
  household: null,
  loading: true,
  creating: false,
  joinStatus: "input",
  error: null,
  loadError: null,
};

/** Стан профілю й поточного домогосподарства; підписки належать лише store (ADR-028). */
export class HouseholdStore {
  readonly #store = createStore<HouseholdState>()(() => initialState);
  readonly state: Pick<StoreApi<HouseholdState>, "getState" | "subscribe"> = this.#store;
  #unsubscribeProfile: (() => void) | null = null;
  #unsubscribeHousehold: (() => void) | null = null;
  #uid: string | null = null;
  #householdId: string | null = null;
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
    this.#store.setState({ ...initialState, uid, loading: true });
    this.#unsubscribeProfile = this.api.subscribeProfile(
      uid,
      (raw) => this.receiveProfile(uid, raw),
      (error: unknown) => this.failLoad(uid, error),
    );
  };

  readonly createHousehold = async (displayName: string, name: string): Promise<void> => {
    const uid = this.#uid;
    if (!uid || this.#store.getState().creating) {
      return;
    }
    this.#store.setState({ creating: true, error: null });
    try {
      await this.creation.createHousehold(uid, displayName, name);
    } catch (error) {
      this.#store.setState({ error: this.errorMessage(error) });
    } finally {
      this.#store.setState({ creating: false });
    }
  };

  readonly joinHousehold = async (displayName: string, code: string): Promise<void> => {
    const uid = this.#uid;
    if (!uid || this.#store.getState().joinStatus === "checking") {
      return;
    }

    this.#store.setState({ joinStatus: "checking" });
    try {
      const joined = await this.joining.joinHousehold(uid, displayName, code);
      this.#store.setState({ joinStatus: joined ? "success" : "error" });
    } catch {
      this.#store.setState({ joinStatus: "error" });
    }
  };

  readonly setJoinError = (): void => {
    this.#store.setState({ joinStatus: "error" });
  };

  readonly clearJoinStatus = (): void => {
    if (this.#store.getState().joinStatus !== "checking") {
      this.#store.setState({ joinStatus: "input" });
    }
  };

  readonly reset = (): void => {
    this.stopSubscriptions();
    this.#uid = null;
    this.#householdId = null;
    this.#store.setState(initialState);
  };

  private receiveProfile(uid: string, raw: unknown): void {
    if (uid !== this.#uid) {
      return;
    }
    try {
      if (raw === null) {
        this.unsubscribeHousehold();
        this.#store.setState({
          profile: null,
          household: null,
          loading: false,
          error: null,
          loadError: null,
        });
        return;
      }

      const profile = this.mapper.toProfile(uid, raw);
      this.#store.setState({ profile, error: null, loadError: null });
      if (this.#householdId === profile.householdId && this.#unsubscribeHousehold) {
        return;
      }
      this.unsubscribeHousehold();
      this.#householdId = profile.householdId;
      this.#store.setState({ loading: true, household: null });
      this.#unsubscribeHousehold = this.api.subscribeHousehold(
        profile.householdId,
        (household) => this.receiveHousehold(uid, profile.householdId, household),
        (error: unknown) => this.failLoad(uid, error),
      );
    } catch (error) {
      this.unsubscribeHousehold();
      this.#store.setState({
        profile: null,
        household: null,
        loading: false,
        loadError: this.errorMessage(error),
      });
    }
  }

  private receiveHousehold(uid: string, householdId: string, raw: unknown): void {
    if (uid !== this.#uid || householdId !== this.#householdId) {
      return;
    }
    try {
      if (raw === null) {
        throw new Error(`Документ households/${householdId} відсутній.`);
      }
      const household = this.mapper.toHousehold(householdId, raw);
      this.#store.setState({ household, loading: false, loadError: null });
    } catch (error) {
      this.#store.setState({
        household: null,
        loading: false,
        loadError: this.errorMessage(error),
      });
    }
  }

  private failLoad(uid: string, error: unknown): void {
    if (uid !== this.#uid) {
      return;
    }
    this.#store.setState({ loading: false, loadError: this.errorMessage(error) });
  }

  private unsubscribeHousehold(): void {
    this.#unsubscribeHousehold?.();
    this.#unsubscribeHousehold = null;
    this.#householdId = null;
  }

  private stopSubscriptions(): void {
    this.#unsubscribeProfile?.();
    this.#unsubscribeProfile = null;
    this.unsubscribeHousehold();
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : "Невідома помилка.";
  }
}
