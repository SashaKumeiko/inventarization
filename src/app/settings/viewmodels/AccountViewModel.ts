import type { AuthStore } from "../../../modules/auth/index.ts";
import type { HouseholdStore } from "../../../modules/household/index.ts";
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

export interface AccountView {
  title: string;
  documentTitle: string;
  signedInAsLabel: string;
  /** Ім'я з профілю домогосподарства; `null`, поки профіль не відомий. */
  displayName: string | null;
  /** Пошта облікового запису Google, якщо Firebase її повідомив. */
  email: string | null;
  signOut: SignOutView;
}

/**
 * Розділ «Акаунт» сторінки «Налаштування» (ADR-035): хто увійшов і вихід з акаунта
 * (ADR-018, AUTH-05).
 */
export class AccountViewModel extends ViewModel<AccountView> {
  private readonly auth: AuthStore;
  private readonly household: HouseholdStore;
  private readonly router: RouterNavigation;
  private readonly modules: readonly AppModule[];

  constructor(
    auth: AuthStore,
    household: HouseholdStore,
    router: RouterNavigation,
    modules: readonly AppModule[],
  ) {
    super([auth.state, household.state]);
    this.auth = auth;
    this.household = household;
    this.router = router;
    this.modules = modules;
  }

  protected createView(): AccountView {
    const { user, signingOut, signOutFailed } = this.auth.state.getState();
    return {
      title: uk.settings.account,
      documentTitle: uk.settings.accountDocumentTitle,
      signedInAsLabel: uk.settings.signedInAs,
      displayName: this.household.state.getState().displayName,
      email: user?.email ?? null,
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
