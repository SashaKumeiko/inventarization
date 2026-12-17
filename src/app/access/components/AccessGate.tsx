import { Navigate, Outlet, useLocation } from "react-router";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import type { AccessLevel } from "../../registry/types.ts";
import { AccessGateViewModel } from "../viewmodels/AccessGateViewModel.ts";
import { LoadProblem } from "./LoadProblem.tsx";
import { SplashScreen } from "./SplashScreen.tsx";

interface AccessGateProps {
  access: AccessLevel;
}

/**
 * Пропускає до вкладених маршрутів лише користувача в стані `access`, інакше перенаправляє.
 * Поки сесія й дані відновлюються, показує splash; без з'єднання чи після помилки
 * завантаження — екран з повторною спробою. Перенаправлення замінює запис історії, тож
 * «Назад» не повертає на закритий маршрут.
 */
export function AccessGate({ access }: AccessGateProps): React.JSX.Element {
  const [view, vm] = useViewModel(AccessGateViewModel, access);
  const location = useLocation();
  const decision = vm.decide({ ...view, location });
  const { texts } = view;

  if (decision.kind === "splash") {
    return <SplashScreen title={texts.splashTitle} />;
  }
  if (decision.kind === "offline") {
    return (
      <LoadProblem
        title={texts.offlineTitle}
        message={texts.offlineMessage}
        retryLabel={texts.retryLabel}
        onRetry={vm.retry}
      />
    );
  }
  if (decision.kind === "loadError") {
    return (
      <LoadProblem
        title={texts.loadFailedTitle}
        message={texts.loadFailedMessage}
        retryLabel={texts.retryLabel}
        onRetry={vm.retry}
        signOut={{ label: texts.signOutLabel, pending: view.signingOut, onClick: vm.signOut }}
      />
    );
  }
  if (decision.kind === "redirect") {
    return <Navigate to={decision.to} replace />;
  }
  return <Outlet />;
}
