import styles from "./SettingsScreen.module.css";
import { useSettingsViewModel } from "../viewmodels/useSettingsViewModel.ts";

/** Екран «Налаштування» оболонки: секції модулів одна під одною (ADR-018). */
export function SettingsScreen() {
  const { title, documentTitle, emptyText, sections } = useSettingsViewModel();

  return (
    <section className={styles.screen}>
      <title>{documentTitle}</title>
      <h1 className={styles.title}>{title}</h1>
      {sections.length === 0 ? (
        <p className={styles.empty}>{emptyText}</p>
      ) : (
        sections.map(({ id, Component }) => <Component key={id} />)
      )}
    </section>
  );
}
