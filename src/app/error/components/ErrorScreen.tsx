import { Button } from "../../../shared/ui/Button.tsx";
import { UpdatePrompt } from "../../pwa/components/UpdatePrompt.tsx";
import styles from "./ErrorScreen.module.css";
import { useErrorScreenViewModel } from "../viewmodels/useErrorScreenViewModel.ts";

/**
 * Екран замість англомовної сторінки React Router, коли під час рендеру сталася помилка.
 * Він заміняє `RootLayout`, тож сам показує підказку оновлення: виправлена версія має дійти
 * й до того, хто застряг на помилці.
 */
export function ErrorScreen() {
  const { title, message, retryLabel, homeLabel, onRetry, onGoHome } = useErrorScreenViewModel();

  return (
    <>
      <main className={styles.screen}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.message}>{message}</p>
        <div className={styles.actions}>
          <Button onClick={onRetry}>{retryLabel}</Button>
          <Button variant="secondary" onClick={onGoHome}>
            {homeLabel}
          </Button>
        </div>
      </main>
      <UpdatePrompt aboveBottomNav={false} />
    </>
  );
}
