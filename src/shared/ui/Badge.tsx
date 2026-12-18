import { Check, TrendingDown, TriangleAlert, type LucideIcon } from "lucide-react";
import type { BadgeTone } from "../types/badgeTone.ts";
import styles from "./Badge.module.css";

interface BadgeProps {
  tone: BadgeTone;
  children: string;
}

/** Статус видно не лише за кольором (REQ-UX-04); мітки категорій — без іконки. */
const STATUS_ICONS: Partial<Record<BadgeTone, LucideIcon>> = {
  ok: Check,
  low: TrendingDown,
  urgent: TriangleAlert,
};

/** Плашка з текстом: колір статусу або категорії. */
export function Badge({ tone, children }: BadgeProps): React.JSX.Element {
  const Icon = STATUS_ICONS[tone];
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      {Icon && <Icon className={styles.icon} aria-hidden />}
      {children}
    </span>
  );
}
