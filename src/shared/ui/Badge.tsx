import type { Status } from "../types/status.ts";
import styles from "./Badge.module.css";

interface BadgeProps {
  tone: Status | "neutral";
  children: string;
}

/** Плашка з текстом: колір статусу або нейтральна (категорія). */
export function Badge({ tone, children }: BadgeProps): React.JSX.Element {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>;
}
