import { SlidersHorizontal, WifiOff } from "lucide-react";
import { NavLink, Outlet } from "react-router";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { BottomNav } from "./BottomNav.tsx";
import styles from "./AppLayout.module.css";
import { AppLayoutViewModel } from "../viewmodels/AppLayoutViewModel.ts";

/**
 * Макет екранів учасника домогосподарства: шапка, вміст поточного екрана і нижня навігація.
 * Область `aria-live` існує завжди, щоб читач екрана оголосив офлайн, коли зникне мережа.
 */
export function AppLayout(): React.JSX.Element {
  const [view] = useViewModel(AppLayoutViewModel);

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <span className={styles.appTitle}>{view.appTitle}</span>
        <div className={styles.offline} aria-live="polite">
          {view.offlineMessage !== null && (
            <>
              <WifiOff className={styles.offlineIcon} aria-hidden="true" />
              {view.offlineMessage}
            </>
          )}
        </div>
        <NavLink
          to={view.settingsLink.path}
          className={styles.settingsLink}
          aria-label={view.settingsLink.label}
        >
          <SlidersHorizontal aria-hidden="true" />
        </NavLink>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <BottomNav ariaLabel={view.navAriaLabel} items={view.navItems} />
    </div>
  );
}

