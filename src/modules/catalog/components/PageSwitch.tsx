import { Link } from "react-router";
import type { PageOption } from "../types/sectionsView.ts";
import styles from "./PageSwitch.module.css";

interface PageSwitchProps {
  label: string;
  pages: readonly PageOption[];
}

/**
 * Перемикач «Запаси | Речі» — посилання, бо вибір живе в адресі. Поточне має `aria-current`, а
 * стилі виділяють його заливкою, рамкою й жирним підписом, не лише кольором.
 */
export function PageSwitch({ label, pages }: PageSwitchProps): React.JSX.Element {
  return (
    <nav className={styles.switch} aria-label={label}>
      {pages.map(({ page, label: pageLabel, path, current }): React.JSX.Element => (
        <Link
          key={page}
          to={path}
          className={styles.option}
          aria-current={current ? "page" : undefined}
        >
          {pageLabel}
        </Link>
      ))}
    </nav>
  );
}
