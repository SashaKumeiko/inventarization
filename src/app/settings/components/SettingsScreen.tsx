import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import styles from "./SettingsScreen.module.css";
import { SignOutSection } from "./SignOutSection.tsx";
import { SettingsViewModel } from "../viewmodels/SettingsViewModel.ts";

/** Екран «Налаштування» оболонки: секції модулів одна під одною і вихід з акаунта (ADR-018). */
export function SettingsScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(SettingsViewModel);

  return (
    <section className={styles.screen}>
      <title>{view.documentTitle}</title>
      <h1 className={styles.title}>{view.title}</h1>
      {view.sections.length === 0 ? (
        <p className={styles.empty}>{view.emptyText}</p>
      ) : (
        view.sections.map(({ id, Component }): React.JSX.Element => <Component key={id} />)
      )}
      <SignOutSection {...view.signOut} onSignOut={vm.signOut} />
    </section>
  );
}
