import styles from "./SettingsScreen.module.css";
import { SignOutSection } from "./SignOutSection.tsx";
import { useSettingsViewModel } from "../viewmodels/useSettingsViewModel.ts";

/** Екран «Налаштування» оболонки: секції модулів одна під одною і вихід з акаунта (ADR-018). */
export function SettingsScreen() {
  const { title, documentTitle, emptyText, sections, signOutView } = useSettingsViewModel();

  return (
    <section className={styles.screen}>
      <title>{documentTitle}</title>
      <h1 className={styles.title}>{title}</h1>
      {sections.length === 0 ? (
        <p className={styles.empty}>{emptyText}</p>
      ) : (
        sections.map(({ id, Component }) => <Component key={id} />)
      )}
      <SignOutSection {...signOutView} />
    </section>
  );
}
