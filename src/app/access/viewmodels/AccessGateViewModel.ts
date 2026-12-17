import type { AuthStatus, AuthStore } from "../../../modules/auth/index.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { LOGIN_PATH, START_PATH } from "../../paths.ts";
import type { AccessLevel } from "../../registry/types.ts";

/** Параметр екрана входу з адресою, на яку повернутися після входу. */
const RETURN_PARAM = "from";

/** Умовне джерело для розбору `from`: адреса цього застосунку має його ж і зберегти. */
const APP_ORIGIN = "https://app.invalid";

export type GateDecision =
  | { kind: "splash" }
  | { kind: "allow" }
  | { kind: "redirect"; to: string };

export interface GateInput {
  /** Стан входу з `view.status`. */
  status: AuthStatus;
  /** Поточна адреса (`useLocation()` у компоненті). */
  location: { pathname: string; search: string; hash: string };
}

export interface AccessGateView {
  status: AuthStatus;
  splashTitle: string;
}

/**
 * Маршрут рівня `access` бачить лише користувач саме в тому стані, для якого маршрут призначено
 * (ADR-018). Рівень — параметр екрана: `useViewModel(AccessGateViewModel, access)`.
 */
export class AccessGateViewModel extends ViewModel<AccessGateView, [access: AccessLevel]> {
  private readonly auth: AuthStore;
  private readonly access: AccessLevel;

  constructor(auth: AuthStore, access: AccessLevel) {
    super([auth.state]);
    this.auth = auth;
    this.access = access;
  }

  protected createView(): AccessGateView {
    return { status: this.auth.state.getState().status, splashTitle: uk.app.title };
  }

  /**
   * Захист маршрутів: показати splash, пустити чи перенаправити. Гість іде на вхід з адресою
   * повернення в `?from=`; той, хто увійшов, з чужого для нього маршруту (зокрема з входу)
   * повертається за `from` або на стартову сторінку.
   *
   * Чистий метод: рішення залежить лише від аргументів і незмінного рівня `access`. Адресу дає
   * компонент (`useLocation()`), бо React Router рендерить нову адресу в transition, і окрема
   * підписка на роутер випередила б відрендерене дерево (ADR-028).
   */
  decide({ status, location }: GateInput): GateDecision {
    if (status === "loading") {
      return { kind: "splash" };
    }
    // Заглушка до HOUSE-02: домогосподарств ще немає, тож кожен, хто увійшов, — учасник.
    const viewer: AccessLevel = status === "signedIn" ? "member" : "public";
    if (viewer === this.access) {
      return { kind: "allow" };
    }
    if (viewer === "public") {
      const from = location.pathname + location.search + location.hash;
      const query = new URLSearchParams({ [RETURN_PARAM]: from });
      return { kind: "redirect", to: `${LOGIN_PATH}?${query}` };
    }
    return {
      kind: "redirect",
      to: this.returnPath(new URLSearchParams(location.search).get(RETURN_PARAM)),
    };
  }

  /** Адреса з `from`, якщо вона веде в цей застосунок, інакше стартова сторінка. */
  private returnPath(from: string | null): string {
    const url = from === null ? null : URL.parse(from, APP_ORIGIN);
    return url?.origin === APP_ORIGIN ? url.pathname + url.search + url.hash : START_PATH;
  }
}
