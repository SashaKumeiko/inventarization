import { Apple, HeartPulse, SprayCan } from "lucide-react";
import { uk } from "../i18n/uk.ts";
import type { ModuleId } from "../types/module.ts";
import styles from "./ModuleIcon.module.css";
import { useLongPressTooltip } from "../hooks/useLongPressTooltip.ts";

const MODULE_ICONS = {
  chemicals: SprayCan,
  groceries: Apple,
  pharmacy: HeartPulse,
} as const;

export function ModuleIcon({ module }: { module: ModuleId }): React.JSX.Element {
  const { tooltipId, open, consumeLongPress, triggerProps } = useLongPressTooltip();
  const Icon = MODULE_ICONS[module];
  const label = uk.nav[module];

  return (
    <span className={styles.wrapper}>
      <button
        type="button"
        className={styles.icon}
        data-module={module}
        aria-label={label}
        aria-describedby={tooltipId}
        {...triggerProps}
        onClick={(event): void => {
          if (consumeLongPress()) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        <Icon aria-hidden="true" />
      </button>
      <span id={tooltipId} role="tooltip" className={styles.tooltip} data-open={open}>
        {label}
      </span>
    </span>
  );
}
