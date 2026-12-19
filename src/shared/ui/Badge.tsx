import type { BadgeTone } from "../types/badgeTone.ts";
import styles from "./Badge.module.css";
import { StatusBadge } from "./StatusBadge.tsx";

interface BadgeProps {
  tone: BadgeTone;
  children: string;
}

/** Плашка з текстом: колір статусу або категорії. */
export function Badge({ tone, children }: BadgeProps): React.JSX.Element {
  if (tone === "ok" || tone === "low" || tone === "urgent") {
    return <StatusBadge status={tone} label={children} />;
  }
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>;
}
