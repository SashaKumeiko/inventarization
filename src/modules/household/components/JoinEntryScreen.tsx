import { Link } from "react-router";
import { uk } from "../../../shared/i18n/uk.ts";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import styles from "./OnboardingScreen.module.css";

/** Точка входу для HOUSE-03; перевірку коду й приєднання реалізує наступний тікет. */
export function JoinEntryScreen() {
  return (
    <main className={styles.screen}>
      <title>{uk.household.joinDocumentTitle}</title>
      <h1 className={screen.title}>{uk.household.joinTitle}</h1>
      <p className={screen.message}>{uk.household.joinComingSoon}</p>
      <label className={styles.field}>
        {uk.household.displayNameLabel}
        <input className={styles.input} autoComplete="name" maxLength={40} required />
      </label>
      <Link to="/onboarding">{uk.household.backToOnboarding}</Link>
    </main>
  );
}
