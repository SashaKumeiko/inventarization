import type { Household } from "../../../shared/entities/household.ts";
import type { HouseholdErrorKind } from "./householdError.ts";
import type { JoinStatus } from "./joinStatus.ts";

export interface HouseholdState {
  household: Household | null;
  /** Коротке ім'я з профілю `users/{uid}` (Q-09); `null`, поки профіль не відомий. */
  displayName: string | null;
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
