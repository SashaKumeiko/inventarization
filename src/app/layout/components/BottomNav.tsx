import { NavLink } from "react-router";
import type { NavEntry } from "../../registry/types.ts";
import styles from "./BottomNav.module.css";

interface BottomNavProps {
  ariaLabel: string;
  items: readonly NavEntry[];
}

/**
 * Нижня панель. Активний пункт позначає `NavLink` атрибутом `aria-current="page"`,
 * а стилі виділяють його формою й жирним підписом, не лише кольором.
 */
export function BottomNav({ ariaLabel, items }: BottomNavProps): React.JSX.Element {
  return (
    <nav className={styles.nav} aria-label={ariaLabel}>
      <ul className={styles.list}>
        {items.map(({ path, label, icon: Icon }): React.JSX.Element => (
          <li key={path} className={styles.item}>
            <NavLink to={path} className={styles.link}>
              <span className={styles.iconWrap}>
                <Icon className={styles.icon} aria-hidden="true" />
              </span>
              <span className={styles.label}>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
