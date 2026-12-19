import { useEffect, useId, useRef, useState } from "react";
import styles from "./ItemName.module.css";

interface ItemNameProps {
  name: string;
  onOpen?: () => void;
}

export function ItemName({ name, onOpen }: ItemNameProps): React.JSX.Element {
  const textRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();
  const pressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const longPressed = useRef(false);
  const [truncated, setTruncated] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect((): (() => void) => {
    const element = textRef.current;
    const measure = (): void => {
      if (element?.textContent === name) setTruncated(element.scrollHeight > element.clientHeight);
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (element) observer?.observe(element);
    return (): void => {
      observer?.disconnect();
      clearTimeout(pressTimer.current);
      clearTimeout(hideTimer.current);
    };
  }, [name]);

  const text = (
    <span ref={textRef} className={styles.text}>
      {name}
    </span>
  );
  return (
    <span
      className={styles.wrapper}
      onPointerDown={(event): void => {
        longPressed.current = false;
        clearTimeout(pressTimer.current);
        if (truncated && (event.pointerType === "touch" || event.pointerType === "pen")) {
          pressTimer.current = setTimeout((): void => {
            longPressed.current = true;
            setShowTooltip(true);
            clearTimeout(hideTimer.current);
            hideTimer.current = setTimeout((): void => setShowTooltip(false), 2500);
          }, 500);
        }
      }}
      onPointerUp={(): void => clearTimeout(pressTimer.current)}
      onPointerCancel={(): void => clearTimeout(pressTimer.current)}
      onPointerLeave={(): void => clearTimeout(pressTimer.current)}
      onContextMenu={(event): void => {
        if (truncated) event.preventDefault();
      }}
    >
      {onOpen ? (
        <button
          type="button"
          className={styles.name}
          aria-describedby={truncated ? tooltipId : undefined}
          onKeyDown={(): void => {
            longPressed.current = false;
          }}
          onClick={(event): void => {
            if (longPressed.current) {
              longPressed.current = false;
              event.preventDefault();
              return;
            }
            onOpen();
          }}
        >
          {text}
        </button>
      ) : (
        <span className={styles.name} aria-describedby={truncated ? tooltipId : undefined}>
          {text}
        </span>
      )}
      {truncated && (
        <span id={tooltipId} role="tooltip" className={styles.tooltip} data-open={showTooltip}>
          {name}
        </span>
      )}
    </span>
  );
}
