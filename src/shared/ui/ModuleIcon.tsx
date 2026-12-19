import { Apple, HeartPulse, SprayCan } from "lucide-react";
import { uk } from "../i18n/uk.ts";
import type { ModuleId } from "../types/module.ts";
import styles from "./ModuleIcon.module.css";

const MODULE_ICONS = {
  chemicals: SprayCan,
  groceries: Apple,
  pharmacy: HeartPulse,
} as const;

export function ModuleIcon({ module }: { module: ModuleId }): React.JSX.Element {
  const Icon = MODULE_ICONS[module];
  const label = uk.nav[module];
  return (
    <span className={styles.icon} data-module={module} title={label}>
      <Icon aria-hidden="true" />
      <span className={styles.label}>{label}</span>
    </span>
  );
}
