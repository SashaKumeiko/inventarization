import styles from "./ItemName.module.css";
import { useIsTruncated } from "../hooks/useIsTruncated.ts";
import { useLongPressTooltip } from "../hooks/useLongPressTooltip.ts";

interface ItemNameProps {
  name: string;
  onOpen?: () => void;
}

export function ItemName({ name, onOpen }: ItemNameProps): React.JSX.Element {
  const { ref: textRef, truncated } = useIsTruncated(name, "height");
  const { tooltipId, open, consumeLongPress, triggerProps } = useLongPressTooltip(truncated);
  const { onKeyDown, ...pointerProps } = triggerProps;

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
