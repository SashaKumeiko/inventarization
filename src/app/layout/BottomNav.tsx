import { NavLink } from "react-router";
import type { NavItem } from "../registry/types.ts";
import styles from "./BottomNav.module.css";

interface BottomNavProps {
  ariaLabel: string;
  items: readonly NavItem[];
}

/**
 * Нижня панель. Активний пункт позначає `NavLink` атрибутом `aria-current="page"`,
 * а стилі виділяють його формою й жирним підписом, не лише кольором.
 */
export function BottomNav({ ariaLabel, items }: BottomNavProps) {
  return (
    <nav className={styles.nav} aria-label={ariaLabel}>
      <ul className={styles.list}>
        {items.map(({ moduleId, path, label, icon: Icon, end }) => (
          <li key={moduleId} className={styles.item}>
            <NavLink to={path} end={end} className={styles.link}>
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
