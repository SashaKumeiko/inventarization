import { Outlet } from "react-router";
import type { AccessLevel } from "../../registry/types.ts";
import { useAccessGateViewModel } from "../viewmodels/useAccessGateViewModel.ts";

interface AccessGateProps {
  access: AccessLevel;
}

/**
 * Пропускає до вкладених маршрутів лише користувача в стані `access`. Перенаправлення
 * на вхід, онбординг чи до застосунку додадуть AUTH-01 і HOUSE-02.
 */
export function AccessGate({ access }: AccessGateProps) {
  const { allowed } = useAccessGateViewModel(access);
  return allowed ? <Outlet /> : null;
}
