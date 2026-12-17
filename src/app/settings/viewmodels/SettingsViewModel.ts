import type { ComponentType } from "react";
import type { AuthStore } from "../../../modules/auth/index.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { RouterNavigation } from "../../../shared/types/router.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { LOGIN_PATH } from "../../paths.ts";
import { resetModules } from "../../registry/lifecycle.ts";
import type { AppModule } from "../../registry/types.ts";

export interface SignOutView {
  label: string;
  question: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Вихід триває: кнопка підтвердження неактивна. */
  pending: boolean;
  /** Текст помилки, якщо останній вихід не вдався. */
  error: string | null;
}

/** Секція модуля на екрані «Налаштування». */
export interface SettingsSection {
  id: string;
  Component: ComponentType;
}

export interface SettingsView {
  title: string;
  documentTitle: string;
  /** Текст, поки жоден модуль не оголосив секцію. */
  emptyText: string;
  /** Секції модулів у порядку реєстрації. */
  sections: readonly SettingsSection[];
  signOut: SignOutView;
}

/** Екран «Налаштування»: секції модулів і вихід з акаунта (ADR-018, AUTH-05). */
export class SettingsViewModel extends ViewModel<SettingsView> {
  private readonly auth: AuthStore;
  private readonly router: RouterNavigation;
  private readonly modules: readonly AppModule[];

  constructor(auth: AuthStore, router: RouterNavigation, modules: readonly AppModule[]) {
    super([auth.state]);
    this.auth = auth;
    this.router = router;
    this.modules = modules;
  }

  protected createView(): SettingsView {
    const { signingOut, signOutFailed } = this.auth.state.getState();
    return {
      title: uk.settings.title,
      documentTitle: uk.settings.documentTitle,
      emptyText: uk.settings.empty,
      sections: this.modules.flatMap(({ id, settingsSection }): SettingsSection[] =>
        settingsSection ? [{ id, Component: settingsSection }] : [],
      ),
      signOut: {
        label: uk.settings.signOut,
        question: uk.settings.signOutQuestion,
        confirmLabel: uk.settings.signOutConfirm,
        cancelLabel: uk.settings.signOutCancel,
        pending: signingOut,
        error: signOutFailed ? uk.settings.signOutFailed : null,
      },
    };
  }

  readonly signOut = (): void => {
    // Спершу скидаємо модулі: після signOut їхні підписки отримали б `permission-denied`.
    resetModules(this.modules);
    void this.leave();
  };

  private async leave(): Promise<void> {
    if (await this.auth.signOut()) {
      // Без `from`: після наступного входу відкриється стартова сторінка, а не «Налаштування».
      await this.router.navigate(LOGIN_PATH, { replace: true });
    }
  }
}
