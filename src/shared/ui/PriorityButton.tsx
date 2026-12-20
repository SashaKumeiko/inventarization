import { Flag, Star } from "lucide-react";
import { PRIORITY_NECESSARY } from "../consts/priority.ts";
import { uk } from "../i18n/uk.ts";
import type { Priority } from "../types/priority.ts";
import styles from "./PriorityButton.module.css";
import { useLongPressTooltip } from "../hooks/useLongPressTooltip.ts";

interface PriorityButtonProps {
  priority: Priority;
  name: string;
  onToggle?: () => void;
}

export function PriorityButton({
  priority,
  name,
  onToggle,
}: PriorityButtonProps): React.JSX.Element {
  const { tooltipId, open, show, hide, consumeLongPress, triggerProps } = useLongPressTooltip();
  const Icon = priority === PRIORITY_NECESSARY ? Flag : Star;
  const label = uk.priority[priority];

  return (
    <span className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        data-readonly={!onToggle}
        data-priority={priority}
        aria-label={`${uk.priority.label}: ${name} — ${label}`}
        aria-describedby={tooltipId}
        {...triggerProps}
        onClick={(event): void => {
          if (consumeLongPress()) {
            event.preventDefault();
            return;
          }
          if (onToggle) {
            hide();
            onToggle();
          } else {
            show();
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
