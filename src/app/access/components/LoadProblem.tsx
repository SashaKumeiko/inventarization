import { Button } from "../../../shared/ui/Button.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import styles from "./LoadProblem.module.css";

interface LoadProblemProps {
  title: string;
  message: string;
  retryLabel: string;
  onRetry: () => void;
  signOut?: { label: string; pending: boolean; onClick: () => void };
}

/** Дані користувача не завантажилися: пояснення, повторна спроба й, за потреби, вихід. */
export function LoadProblem({
  title,
  message,
  retryLabel,
  onRetry,
  signOut,
}: LoadProblemProps): React.JSX.Element {
  return (
    <main className={styles.screen}>
      <h1 className={screen.title}>{title}</h1>
      <p className={screen.message} role="alert">
        {message}
      </p>
      <div className={styles.actions}>
        <Button onClick={onRetry}>{retryLabel}</Button>
        {signOut && (
          <Button variant="secondary" loading={signOut.pending} onClick={signOut.onClick}>
            {signOut.label}
          </Button>
        )}
      </div>
    </main>
  );
}
