import { Navigate, Outlet } from "react-router";
import type { AccessLevel } from "../../registry/types.ts";
import { useAccessGateViewModel } from "../viewmodels/useAccessGateViewModel.ts";
import { SplashScreen } from "./SplashScreen.tsx";

interface AccessGateProps {
  access: AccessLevel;
}

/**
 * Пропускає до вкладених маршрутів лише користувача в стані `access`, інакше перенаправляє.
 * Поки сесія відновлюється, показує splash. Перенаправлення замінює запис історії, тож
 * «Назад» не повертає на закритий маршрут.
 */
export function AccessGate({ access }: AccessGateProps) {
  const { decision, splashTitle } = useAccessGateViewModel(access);

  if (decision.kind === "splash") {
    return <SplashScreen title={splashTitle} />;
  }
  if (decision.kind === "redirect") {
    return <Navigate to={decision.to} replace />;
  }
  return <Outlet />;
}
