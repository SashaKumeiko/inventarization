import { useEffect, useRef, useState } from "react";
import styles from "./ItemName.module.css";
import { useLongPressTooltip } from "../hooks/useLongPressTooltip.ts";

interface ItemNameProps {
  name: string;
  onOpen?: () => void;
}

export function ItemName({ name, onOpen }: ItemNameProps): React.JSX.Element {
  const textRef = useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = useState(false);
  const { tooltipId, open, consumeLongPress, triggerProps } = useLongPressTooltip(truncated);
  const { onKeyDown, ...pointerProps } = triggerProps;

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
    };
  }, [name]);

  const text = (
    <span ref={textRef} className={styles.text}>
      {name}
    </span>
  );
  return (
    <span className={styles.wrapper} {...pointerProps}>
      {onOpen ? (
        <button
          type="button"
          className={styles.name}
          aria-describedby={truncated ? tooltipId : undefined}
          onKeyDown={onKeyDown}
          onClick={(event): void => {
            if (consumeLongPress()) {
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
        <span id={tooltipId} role="tooltip" className={styles.tooltip} data-open={open}>
          {name}
        </span>
      )}
    </span>
  );
}
