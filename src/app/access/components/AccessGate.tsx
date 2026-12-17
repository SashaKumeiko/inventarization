import { Navigate, Outlet, useLocation } from "react-router";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import type { AccessLevel } from "../../registry/types.ts";
import { AccessGateViewModel } from "../viewmodels/AccessGateViewModel.ts";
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
  const [view, vm] = useViewModel(AccessGateViewModel, access);
  const location = useLocation();
  const decision = vm.decide({
    status: view.status,
    householdLoading: view.householdLoading,
    hasHousehold: view.hasHousehold,
    householdError: view.householdError,
    location,
  });

  if (decision.kind === "splash") {
    return <SplashScreen title={view.splashTitle} />;
  }
  if (decision.kind === "error") {
    return <SplashScreen title={view.splashTitle} error={decision.message} />;
  }
  if (decision.kind === "redirect") {
    return <Navigate to={decision.to} replace />;
  }
  return <Outlet />;
}
