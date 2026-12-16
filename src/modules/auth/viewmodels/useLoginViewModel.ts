import { uk } from "../../../shared/i18n/uk.ts";
import { useAuthStore } from "../stores/authStore.ts";
import { signInErrorMessage } from "./loginLogic.ts";

export interface LoginViewModel {
  title: string;
  documentTitle: string;
  message: string;
  signInLabel: string;
  isSigningIn: boolean;
  /** Текст помилки входу або `null`. */
  error: string | null;
  onSignIn: () => void;
}

/** Екран входу: кнопка «Увійти через Google», стан завантаження й помилка останньої спроби. */
export function useLoginViewModel(): LoginViewModel {
  const isSigningIn = useAuthStore((state) => state.signingIn);
  const signInError = useAuthStore((state) => state.signInError);
  const signInWithGoogle = useAuthStore((state) => state.signInWithGoogle);

  return {
    title: uk.app.title,
    documentTitle: uk.auth.loginDocumentTitle,
    message: uk.auth.loginMessage,
    signInLabel: isSigningIn ? uk.auth.signingIn : uk.auth.signInWithGoogle,
    isSigningIn,
    error: signInErrorMessage(signInError),
    // store не кидає: помилка — у signInError.
    onSignIn: () => {
      void signInWithGoogle();
    },
  };
}
