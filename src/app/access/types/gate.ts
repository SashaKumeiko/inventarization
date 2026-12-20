import type { AuthStatus } from "../../../modules/auth/index.ts";

export type GateDecision =
  | { kind: "splash" }
  | { kind: "offline" }
  | { kind: "loadError" }
  | { kind: "allow" }
  | { kind: "redirect"; to: string };

export interface AccessGateTexts {
  splashTitle: string;
  offlineTitle: string;
  offlineMessage: string;
  loadFailedTitle: string;
  loadFailedMessage: string;
  retryLabel: string;
  signOutLabel: string;
}

/** Стан, від якого залежить захист маршруту. */
export interface GateState {
  /** Стан входу. */
  status: AuthStatus;
  householdLoading: boolean;
  hasHousehold: boolean;
  /** Профіль чи домогосподарство не завантажилися. */
  householdFailed: boolean;
  /** Мережі немає, а кеш не знає даних, або завантаження впало через мережу. */
  offline: boolean;
}

export interface GateInput extends GateState {
  /** Поточна адреса (`useLocation()` у компоненті). */
  location: { pathname: string; search: string; hash: string };
}
