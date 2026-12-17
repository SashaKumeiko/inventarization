import type { AuthStatus, AuthStore } from "../../../modules/auth/index.ts";
import { ONBOARDING_PATH, type HouseholdStore } from "../../../modules/household/index.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import type { ConnectivityStore } from "../../connectivity/index.ts";
import { LOGIN_PATH, START_PATH } from "../../paths.ts";
import type { AccessLevel } from "../../registry/types.ts";

/** Параметр екрана входу з адресою, на яку повернутися після входу. */
const RETURN_PARAM = "from";

/** Умовне джерело для розбору `from`: адреса цього застосунку має його ж і зберегти. */
const APP_ORIGIN = "https://app.invalid";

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

export interface AccessGateView {
  /** Стан входу. */
  status: AuthStatus;
  householdLoading: boolean;
  hasHousehold: boolean;
  /** Профіль чи домогосподарство не завантажилися. */
  householdFailed: boolean;
  /** Мережі немає, а кеш не знає даних, або завантаження впало через мережу. */
  offline: boolean;
  /** Вихід з екрана помилки триває. */
  signingOut: boolean;
  texts: AccessGateTexts;
}

export type GateInput = Omit<AccessGateView, "signingOut" | "texts"> & {
  /** Поточна адреса (`useLocation()` у компоненті). */
  location: { pathname: string; search: string; hash: string };
};

/**
 * Маршрут рівня `access` бачить лише користувач саме в тому стані, для якого маршрут призначено
 * (ADR-018). Рівень — параметр екрана: `useViewModel(AccessGateViewModel, access)`.
 */
export class AccessGateViewModel extends ViewModel<AccessGateView, [access: AccessLevel]> {
  private readonly auth: AuthStore;
  private readonly household: HouseholdStore;
  private readonly connectivity: ConnectivityStore;
  private readonly access: AccessLevel;

  constructor(
    auth: AuthStore,
    household: HouseholdStore,
    connectivity: ConnectivityStore,
    access: AccessLevel,
  ) {
    super([auth.state, household.state, connectivity.state]);
    this.auth = auth;
    this.household = household;
    this.connectivity = connectivity;
    this.access = access;
  }

  protected createView(): AccessGateView {
    const { household, loading, awaitingServer, loadError } = this.household.state.getState();
    const { status, signingOut } = this.auth.state.getState();
    const { online } = this.connectivity.state.getState();
    return {
      status,
      householdLoading: loading,
      hasHousehold: household !== null,
      householdFailed: loadError !== null,
      offline: (loading && awaitingServer && !online) || loadError === "network",
      signingOut,
      texts: {
        splashTitle: uk.app.title,
        offlineTitle: uk.access.offlineTitle,
        offlineMessage: uk.access.offlineMessage,
        loadFailedTitle: uk.access.loadFailedTitle,
        loadFailedMessage: uk.access.loadFailedMessage,
        retryLabel: uk.access.retry,
        signOutLabel: uk.access.signOut,
      },
    };
  }

  /**
   * Захист маршрутів: показати splash, екран без з'єднання чи помилки, пустити чи перенаправити.
   * Гість іде на вхід з адресою повернення в `?from=`; той, хто увійшов, з чужого для нього
   * маршруту (зокрема з входу) без домогосподарства йде на онбординг; учасник повертається за
   * `from` або на стартову сторінку.
   *
   * Чистий метод: рішення залежить лише від аргументів і незмінного рівня `access`. Адресу дає
   * компонент (`useLocation()`), бо React Router рендерить нову адресу в transition, і окрема
   * підписка на роутер випередила б відрендерене дерево (ADR-028).
   */
  decide({
    status,
    householdLoading,
    hasHousehold,
    householdFailed,
    offline,
    location,
  }: GateInput): GateDecision {
    if (status === "loading") {
      return { kind: "splash" };
    }
    if (status === "signedIn") {
      if (offline) {
        return { kind: "offline" };
      }
      if (householdFailed) {
        return { kind: "loadError" };
      }
      if (householdLoading) {
        return { kind: "splash" };
      }
    }
    const viewer: AccessLevel =
      status === "signedOut" ? "public" : hasHousehold ? "member" : "signedIn";
    if (viewer === this.access) {
      return { kind: "allow" };
    }
    if (viewer === "public") {
      const from = location.pathname + location.search + location.hash;
      const query = new URLSearchParams({ [RETURN_PARAM]: from });
      return { kind: "redirect", to: `${LOGIN_PATH}?${query}` };
    }
    if (viewer === "signedIn" && this.access === "member") {
      return { kind: "redirect", to: ONBOARDING_PATH };
    }
    return {
      kind: "redirect",
      to: this.returnPath(new URLSearchParams(location.search).get(RETURN_PARAM)),
    };
  }

  readonly retry = (): void => {
    this.household.retry();
  };

  /** Модулі даних не запущені (домогосподарства немає); household скидає вихід (ADR-018). */
  readonly signOut = (): void => {
    void this.auth.signOut();
  };

  /** Адреса з `from`, якщо вона веде в цей застосунок, інакше стартова сторінка. */
  private returnPath(from: string | null): string {
    const url = from === null ? null : URL.parse(from, APP_ORIGIN);
    return url?.origin === APP_ORIGIN ? url.pathname + url.search + url.hash : START_PATH;
  }
}
