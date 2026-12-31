import { NavLink } from "react-router";
import { NavItemContent } from "../../../shared/ui/NavItemContent.tsx";
import type { NavItem } from "../types/nav.ts";
import styles from "./BottomNav.module.css";

interface BottomNavItemProps {
  item: NavItem;
}

/**
 * Розділ нижньої панелі. Активний пункт позначає `NavLink` атрибутом `aria-current="page"`,
 * а стилі виділяють його формою й жирним підписом, не лише кольором.
 */
export function BottomNavItem({ item }: BottomNavItemProps): React.JSX.Element {
  const { path, label, icon, count, ariaLabel } = item;
  return (
    <li className={styles.item}>
      <NavLink to={path} className={styles.link} aria-label={ariaLabel}>
        <NavItemContent label={label} icon={icon} count={count} />
      </NavLink>
    </li>
  );
}
