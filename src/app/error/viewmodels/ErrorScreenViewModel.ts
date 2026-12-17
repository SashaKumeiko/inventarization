import { uk } from "../../../shared/i18n/uk.ts";
import type { RouterNavigation } from "../../../shared/types/router.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { START_PATH } from "../../paths.ts";

export interface ErrorScreenView {
  title: string;
  message: string;
  retryLabel: string;
  homeLabel: string;
}

/**
 * Екран помилки рендеру. Деталі помилки в консоль пише React Router (і React у dev-режимі),
 * тож тут їх не читаємо й не показуємо.
 */
export class ErrorScreenViewModel extends ViewModel<ErrorScreenView> {
  private readonly router: RouterNavigation;

  constructor(router: RouterNavigation) {
    super();
    this.router = router;
  }

  protected createView(): ErrorScreenView {
    return {
      title: uk.error.title,
      message: uk.error.message,
      retryLabel: uk.error.retry,
      homeLabel: uk.error.home,
    };
  }

  readonly retry = (): void => {
    window.location.reload();
  };

  readonly goHome = (): void => {
    void this.router.navigate(START_PATH, { replace: true });
  };
}
