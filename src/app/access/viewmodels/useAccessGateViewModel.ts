import { useLocation } from "react-router";
import { useAuthStore } from "../../../modules/auth/index.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { AccessLevel } from "../../registry/types.ts";
import { decideAccess, type GateDecision } from "./accessLogic.ts";

export interface AccessGateViewModel {
  decision: GateDecision;
  splashTitle: string;
}

/** Маршрут бачить лише користувач саме в тому стані, для якого маршрут призначено (ADR-018). */
export function useAccessGateViewModel(access: AccessLevel): AccessGateViewModel {
  const status = useAuthStore((state) => state.status);
  const location = useLocation();

  return {
    decision: decideAccess({ status, routeAccess: access, location }),
    splashTitle: uk.app.title,
  };
}
