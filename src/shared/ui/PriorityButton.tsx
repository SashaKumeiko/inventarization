import { Flag, Star } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { PRIORITY_NECESSARY } from "../consts/priority.ts";
import { uk } from "../i18n/uk.ts";
import type { Priority } from "../types/priority.ts";
import styles from "./PriorityButton.module.css";

interface PriorityButtonProps {
  priority: Priority;
  name: string;
  onToggle?: () => void;
}

const LONG_PRESS_MS = 500;
const TOOLTIP_MS = 2500;

export function PriorityButton({
  priority,
  name,
  onToggle,
}: PriorityButtonProps): React.JSX.Element {
  const tooltipId = useId();
  const pressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const longPressed = useRef(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const Icon = priority === PRIORITY_NECESSARY ? Flag : Star;
  const label = uk.priority[priority];

  useEffect((): (() => void) => {
    return (): void => {
      clearTimeout(pressTimer.current);
      clearTimeout(hideTimer.current);
    };
  }, []);

  return (
    <span className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        data-readonly={!onToggle}
        data-priority={priority}
        aria-label={`${uk.priority.label}: ${name} — ${label}`}
        aria-describedby={tooltipId}
        onPointerDown={(event): void => {
          longPressed.current = false;
          clearTimeout(pressTimer.current);
          if (event.pointerType === "touch" || event.pointerType === "pen") {
            pressTimer.current = setTimeout((): void => {
              longPressed.current = true;
              setShowTooltip(true);
              clearTimeout(hideTimer.current);
              hideTimer.current = setTimeout((): void => setShowTooltip(false), TOOLTIP_MS);
            }, LONG_PRESS_MS);
          }
        }}
        onPointerUp={(): void => clearTimeout(pressTimer.current)}
        onPointerCancel={(): void => clearTimeout(pressTimer.current)}
        onPointerLeave={(): void => clearTimeout(pressTimer.current)}
        onKeyDown={(): void => {
          longPressed.current = false;
        }}
        onContextMenu={(event): void => event.preventDefault()}
        onClick={(event): void => {
          if (longPressed.current) {
            longPressed.current = false;
            event.preventDefault();
            return;
          }
          if (onToggle) {
            setShowTooltip(false);
            onToggle();
          } else {
            setShowTooltip(true);
            clearTimeout(hideTimer.current);
            hideTimer.current = setTimeout((): void => setShowTooltip(false), TOOLTIP_MS);
          }
        }}
      >
        <Icon aria-hidden="true" />
      </button>
      <span id={tooltipId} role="tooltip" className={styles.tooltip} data-open={showTooltip}>
        {label}
      </span>
    </span>
  );
}
