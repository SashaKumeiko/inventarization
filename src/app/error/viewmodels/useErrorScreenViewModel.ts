import { useNavigate } from "react-router";
import { uk } from "../../../shared/i18n/uk.ts";
import { START_PATH } from "../../paths.ts";

export interface ErrorScreenViewModel {
  title: string;
  message: string;
  retryLabel: string;
  homeLabel: string;
  onRetry: () => void;
  onGoHome: () => void;
}

/**
 * Екран помилки рендеру. Деталі помилки в консоль пише React Router (і React у dev-режимі),
 * тож тут їх не читаємо й не показуємо.
 */
export function useErrorScreenViewModel(): ErrorScreenViewModel {
  const navigate = useNavigate();

  return {
    title: uk.error.title,
    message: uk.error.message,
    retryLabel: uk.error.retry,
    homeLabel: uk.error.home,
    onRetry: () => {
      window.location.reload();
    },
    onGoHome: () => {
      void navigate(START_PATH, { replace: true });
    },
  };
}
