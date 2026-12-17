import { Button } from "../../../shared/ui/Button.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { UpdatePrompt } from "../../pwa/index.ts";
import styles from "./ErrorScreen.module.css";
import { ErrorScreenViewModel } from "../viewmodels/ErrorScreenViewModel.ts";

/**
 * Екран замість англомовної сторінки React Router, коли під час рендеру сталася помилка.
 * Він заміняє `RootLayout`, тож сам показує підказку оновлення: виправлена версія має дійти
 * й до того, хто застряг на помилці.
 */
export function ErrorScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(ErrorScreenViewModel);

  return (
    <>
      <main className={styles.screen}>
        <h1 className={screen.title}>{view.title}</h1>
        <p className={screen.message}>{view.message}</p>
        <div className={styles.actions}>
          <Button onClick={vm.retry}>{view.retryLabel}</Button>
          <Button variant="secondary" onClick={vm.goHome}>
            {view.homeLabel}
          </Button>
        </div>
      </main>
      <UpdatePrompt aboveBottomNav={false} />
    </>
  );
}
