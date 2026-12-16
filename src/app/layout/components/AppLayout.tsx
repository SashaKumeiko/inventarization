import { Outlet } from "react-router";
import { BottomNav } from "./BottomNav.tsx";
import styles from "./AppLayout.module.css";
import { useAppLayoutViewModel } from "../viewmodels/useAppLayoutViewModel.ts";

/** Макет екранів учасника домогосподарства: шапка, вміст поточного екрана і нижня навігація. */
export function AppLayout() {
  const { appTitle, navAriaLabel, navItems } = useAppLayoutViewModel();

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <span className={styles.appTitle}>{appTitle}</span>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <BottomNav ariaLabel={navAriaLabel} items={navItems} />
    </div>
  );
}
