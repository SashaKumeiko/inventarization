import { Outlet } from "react-router";
import { UpdatePrompt } from "../pwa/components/UpdatePrompt.tsx";
import { BottomNav } from "./BottomNav.tsx";
import styles from "./AppLayout.module.css";
import { useAppLayoutViewModel } from "./useAppLayoutViewModel.ts";

/** Загальний макет: шапка, вміст поточного екрана, підказка оновлення і нижня навігація. */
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
      <UpdatePrompt />
      <BottomNav ariaLabel={navAriaLabel} items={navItems} />
    </div>
  );
}
