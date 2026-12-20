import { Check, TrendingDown, TriangleAlert } from "lucide-react";
import type { Status } from "../types/status.ts";
import badge from "./Badge.module.css";
import styles from "./StatusBadge.module.css";
import { useLongPressTooltip } from "../hooks/useLongPressTooltip.ts";

const ICONS = { ok: Check, low: TrendingDown, urgent: TriangleAlert } as const;

export function StatusBadge({
  status,
  label,
  toggleLabel,
  onToggle,
}: {
  status: Status;
  label: string;
  toggleLabel?: string;
  onToggle?: () => void;
}): React.JSX.Element {
  const { tooltipId, open, hide, consumeLongPress, triggerProps } = useLongPressTooltip();
  const Icon = ICONS[status];

  return (
    <span className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        aria-label={toggleLabel ?? label}
        aria-describedby={tooltipId}
        {...triggerProps}
        onClick={(event): void => {
          if (consumeLongPress()) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          hide();
          onToggle?.();
        }}
      >
        <span className={`${badge.badge} ${badge[status]}`}>
          <Icon className={badge.icon} aria-hidden="true" />
          <span className={styles.srOnly}>{label}</span>
        </span>
      </button>
      <span id={tooltipId} role="tooltip" className={styles.tooltip} data-open={open}>
        {label}
      </span>
    </span>
  );
}
