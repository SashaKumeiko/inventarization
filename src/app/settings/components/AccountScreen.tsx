import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { AccountViewModel } from "../viewmodels/AccountViewModel.ts";
import styles from "./AccountScreen.module.css";
import { SignOutSection } from "./SignOutSection.tsx";

/**
 * Розділ «Акаунт» сторінки «Налаштування»: хто увійшов, а внизу — окрема кнопка «Вийти» з
 * підтвердженням (ADR-035).
 */
export function AccountScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(AccountViewModel);

  return (
    <section className={styles.screen}>
      <title>{view.documentTitle}</title>
      <h1 className={styles.title}>{view.title}</h1>
      <div className={styles.card}>
        <span className={styles.label}>{view.signedInAsLabel}</span>
        {view.displayName !== null && <span className={styles.name}>{view.displayName}</span>}
        {view.email !== null && <span className={styles.email}>{view.email}</span>}
      </div>
      <div className={styles.signOut}>
        <SignOutSection {...view.signOut} onSignOut={vm.signOut} />
      </div>
    </section>
  );
}
