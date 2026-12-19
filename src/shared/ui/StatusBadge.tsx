import { Check, TrendingDown, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Status } from "../types/status.ts";
import badge from "./Badge.module.css";
import styles from "./StatusBadge.module.css";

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
  const pressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const longPressed = useRef(false);
  const [open, setOpen] = useState(false);
  const Icon = ICONS[status];

  useEffect(
    (): (() => void) => (): void => {
      clearTimeout(pressTimer.current);
      clearTimeout(hideTimer.current);
    },
    [],
  );

  return (
    <span className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        aria-label={toggleLabel ?? label}
        onPointerDown={(event): void => {
          longPressed.current = false;
          clearTimeout(pressTimer.current);
          if (event.pointerType === "touch" || event.pointerType === "pen") {
            pressTimer.current = setTimeout((): void => {
              longPressed.current = true;
              setOpen(true);
              clearTimeout(hideTimer.current);
              hideTimer.current = setTimeout((): void => setOpen(false), 2500);
            }, 500);
          }
        }}
        onPointerUp={(): void => clearTimeout(pressTimer.current)}
        onPointerCancel={(): void => clearTimeout(pressTimer.current)}
        onPointerLeave={(): void => clearTimeout(pressTimer.current)}
        onContextMenu={(event): void => event.preventDefault()}
        onClick={(event): void => {
          if (longPressed.current) {
            longPressed.current = false;
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          if (onToggle) onToggle();
          else {
            setOpen(true);
            clearTimeout(hideTimer.current);
            hideTimer.current = setTimeout((): void => setOpen(false), 2500);
          }
        }}
      >
        <span className={`${badge.badge} ${badge[status]}`}>
          <Icon className={badge.icon} aria-hidden="true" />
          <span className={styles.srOnly}>{label}</span>
        </span>
        <span className={styles.tooltip} data-open={open} aria-hidden="true">
          {label}
        </span>
      </button>
    </span>
  );
}
