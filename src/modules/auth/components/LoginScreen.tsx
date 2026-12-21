import { Button } from "../../../shared/ui/Button.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import styles from "./LoginScreen.module.css";
import { LoginViewModel } from "../viewmodels/LoginViewModel.ts";

/** Екран входу (`/login`, рівень `public`). Після входу захист маршрутів сам веде далі. */
export function LoginScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(LoginViewModel);

  return (
    <main className={styles.screen}>
      <title>{view.documentTitle}</title>
      <h1 className={screen.title}>{view.title}</h1>
      <p className={screen.message}>{view.message}</p>
      {view.notice && <p className={styles.notice}>{view.notice}</p>}
      <Button className={styles.signIn} onClick={vm.signIn} loading={view.isSigningIn}>
        {view.signInLabel}
      </Button>
      {/* Елемент з role="alert" читач екрана оголошує й тоді, коли той з'являється в DOM. */}
      {view.error && (
        <p className={styles.error} role="alert">
          {view.error}
        </p>
      )}
    </main>
  );
}
