import { Button } from "../../../shared/ui/Button.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import styles from "./LoginScreen.module.css";
import { useLoginViewModel } from "../viewmodels/useLoginViewModel.ts";

/** Екран входу (`/login`, рівень `public`). Після входу захист маршрутів сам веде далі. */
export function LoginScreen() {
  const { title, documentTitle, message, signInLabel, isSigningIn, error, onSignIn } =
    useLoginViewModel();

  return (
    <main className={styles.screen}>
      <title>{documentTitle}</title>
      <h1 className={screen.title}>{title}</h1>
      <p className={screen.message}>{message}</p>
      <Button
        className={styles.signIn}
        onClick={onSignIn}
        disabled={isSigningIn}
        aria-busy={isSigningIn}
      >
        {signInLabel}
      </Button>
      {/* Елемент з role="alert" читач екрана оголошує й тоді, коли той з'являється в DOM. */}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </main>
  );
}
