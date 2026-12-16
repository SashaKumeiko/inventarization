import { Button } from "../../../shared/ui/Button.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import { UpdatePrompt } from "../../pwa/index.ts";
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
        <h1 className={screen.title}>{title}</h1>
        <p className={screen.message}>{message}</p>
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
