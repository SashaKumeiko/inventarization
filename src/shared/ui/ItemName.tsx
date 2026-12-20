import styles from "./ItemName.module.css";
import { useNameFit } from "../hooks/useNameFit.ts";
import { useLongPressTooltip } from "../hooks/useLongPressTooltip.ts";

interface ItemNameProps {
  name: string;
  onOpen?: () => void;
}

export function ItemName({ name, onOpen }: ItemNameProps): React.JSX.Element {
  const { ref: textRef, singleLine, truncated } = useNameFit(name);
  const { tooltipId, open, consumeLongPress, triggerProps } = useLongPressTooltip(truncated);
  const { onKeyDown, ...pointerProps } = triggerProps;

  const text = (
    <span ref={textRef} className={styles.text} data-single-line={singleLine}>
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
