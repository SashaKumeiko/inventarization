import { NavLink } from "react-router";
import type { NavItem } from "../viewmodels/AppLayoutViewModel.ts";
import styles from "./BottomNav.module.css";

interface BottomNavItemProps {
  item: NavItem;
}

/**
 * Розділ нижньої панелі. Активний пункт позначає `NavLink` атрибутом `aria-current="page"`,
 * а стилі виділяють його формою й жирним підписом, не лише кольором.
 */
export function BottomNavItem({ item }: BottomNavItemProps): React.JSX.Element {
  const { path, label, icon: Icon, count, ariaLabel } = item;
  return (
    <li className={styles.item}>
      <NavLink to={path} className={styles.link} aria-label={ariaLabel}>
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
  );
}
