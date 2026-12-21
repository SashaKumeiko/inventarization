import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import type { AuthStore } from "../stores/AuthStore.ts";
import type { SignInError } from "../types/signInError.ts";

export interface LoginView {
  title: string;
  documentTitle: string;
  message: string;
  signInLabel: string;
  isSigningIn: boolean;
  /** Чому застосунок вийшов сам (сесія завершилася) або `null`. */
  notice: string | null;
  /** Текст помилки входу або `null`. */
  error: string | null;
}

/**
 * Екран входу: кнопка «Увійти через Google», стан завантаження, помилка останньої спроби й
 * пояснення, якщо сесія завершилася (AUTH-06).
 */
export class LoginViewModel extends ViewModel<LoginView> {
  private readonly auth: AuthStore;

  constructor(auth: AuthStore) {
    super([auth.state]);
    this.auth = auth;
  }

  protected createView(): LoginView {
    const { signingIn, signInError, sessionEnded } = this.auth.state.getState();
    return {
      title: uk.app.title,
      documentTitle: uk.auth.loginDocumentTitle,
      message: uk.auth.loginMessage,
      signInLabel: uk.auth.signInWithGoogle,
      isSigningIn: signingIn,
      notice: sessionEnded ? uk.auth.sessionEnded : null,
      error: this.errorText(signInError),
    };
  }

  /** Текст помилки входу або `null`, якщо помилки немає. */
  private errorText(error: SignInError | null): string | null {
    return error ? uk.auth.signInErrors[error] : null;
  }

  readonly signIn = (): void => {
    // Store не кидає: помилка — у signInError.
    void this.auth.signInWithGoogle();
  };
}
