import { Apple, HeartPulse, SprayCan } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { uk } from "../i18n/uk.ts";
import type { ModuleId } from "../types/module.ts";
import styles from "./ModuleIcon.module.css";

const MODULE_ICONS = {
  chemicals: SprayCan,
  groceries: Apple,
  pharmacy: HeartPulse,
} as const;

const TOOLTIP_MS = 2500;

export function ModuleIcon({ module }: { module: ModuleId }): React.JSX.Element {
  const tooltipId = useId();
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const Icon = MODULE_ICONS[module];
  const label = uk.nav[module];

  useEffect(
    (): (() => void) => (): void => {
      clearTimeout(hideTimer.current);
    },
    [],
  );

  return (
    <span className={styles.wrapper}>
      <button
        type="button"
        className={styles.icon}
        data-module={module}
        aria-label={label}
        aria-describedby={tooltipId}
        onClick={(): void => {
          setOpen(true);
          clearTimeout(hideTimer.current);
          hideTimer.current = setTimeout((): void => setOpen(false), TOOLTIP_MS);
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
