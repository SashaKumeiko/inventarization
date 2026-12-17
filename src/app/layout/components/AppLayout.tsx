import { Outlet } from "react-router";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { BottomNav } from "./BottomNav.tsx";
import styles from "./AppLayout.module.css";
import { AppLayoutViewModel } from "../viewmodels/AppLayoutViewModel.ts";

/** Макет екранів учасника домогосподарства: шапка, вміст поточного екрана і нижня навігація. */
export function AppLayout(): React.JSX.Element {
  const [view] = useViewModel(AppLayoutViewModel);

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <span className={styles.appTitle}>{view.appTitle}</span>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <BottomNav ariaLabel={view.navAriaLabel} items={view.navItems} />
    </div>
  );
}
