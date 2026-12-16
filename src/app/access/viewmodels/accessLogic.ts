import type { AuthStatus } from "../../../modules/auth/index.ts";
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

interface GateInput {
  status: AuthStatus;
  /** Рівень доступу маршруту, який відкривають. */
  routeAccess: AccessLevel;
  /** Поточна адреса (`useLocation()`). */
  location: { pathname: string; search: string; hash: string };
}

/** Адреса з `from`, якщо вона веде в цей застосунок, інакше стартова сторінка. */
function returnPath(from: string | null): string {
  const url = from === null ? null : URL.parse(from, APP_ORIGIN);
  return url?.origin === APP_ORIGIN ? url.pathname + url.search + url.hash : START_PATH;
}

/**
 * Захист маршрутів: показати splash, пустити чи перенаправити. Гість іде на вхід з адресою
 * повернення в `?from=`; той, хто увійшов, з чужого для нього маршруту (зокрема з входу)
 * повертається за `from` або на стартову сторінку.
 */
export function decideAccess({ status, routeAccess, location }: GateInput): GateDecision {
  if (status === "loading") {
    return { kind: "splash" };
  }
  // Заглушка до HOUSE-02: домогосподарств ще немає, тож кожен, хто увійшов, — учасник.
  const viewer: AccessLevel = status === "signedIn" ? "member" : "public";
  if (viewer === routeAccess) {
    return { kind: "allow" };
  }
  if (viewer === "public") {
    const from = location.pathname + location.search + location.hash;
    const query = new URLSearchParams({ [RETURN_PARAM]: from });
    return { kind: "redirect", to: `${LOGIN_PATH}?${query}` };
  }
  return {
    kind: "redirect",
    to: returnPath(new URLSearchParams(location.search).get(RETURN_PARAM)),
  };
}
