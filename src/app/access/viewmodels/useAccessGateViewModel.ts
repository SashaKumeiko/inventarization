import type { AccessLevel } from "../../registry/types.ts";

/**
 * Заглушка до AUTH-01: входу ще немає, тож кожен вважається учасником домогосподарства.
 * AUTH-01 і HOUSE-02 замінять її станом сесії й домогосподарства.
 */
const STUB_VIEWER_ACCESS: AccessLevel = "member";

export interface AccessGateViewModel {
  allowed: boolean;
}

/** Маршрут бачить лише користувач саме в тому стані, для якого маршрут призначено (ADR-018). */
export function useAccessGateViewModel(access: AccessLevel): AccessGateViewModel {
  return { allowed: STUB_VIEWER_ACCESS === access };
}
