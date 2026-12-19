import { NavLink } from "react-router";
import type { AppLayoutView } from "../viewmodels/AppLayoutViewModel.ts";
import styles from "./BottomNav.module.css";

interface BottomNavProps {
  ariaLabel: string;
  items: AppLayoutView["navItems"];
}

/**
 * Нижня панель. Активний пункт позначає `NavLink` атрибутом `aria-current="page"`,
 * а стилі виділяють його формою й жирним підписом, не лише кольором.
 */
export function BottomNav({ ariaLabel, items }: BottomNavProps): React.JSX.Element {
  return (
    <nav className={styles.nav} aria-label={ariaLabel}>
      <ul className={styles.list}>
        {items.map(
          ({ path, label, icon: Icon, count, ariaLabel: itemAriaLabel }): React.JSX.Element => (
            <li key={path} className={styles.item}>
              <NavLink to={path} className={styles.link} aria-label={itemAriaLabel}>
                <span className={styles.iconWrap}>
                  <Icon className={styles.icon} aria-hidden="true" />
                  {count !== null && (
                    <span className={styles.count} aria-hidden="true">
                      {count}
                    </span>
                  )}
                </span>
                <span className={styles.label}>{label}</span>
              </NavLink>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}
