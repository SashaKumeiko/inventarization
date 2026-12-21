import { useId } from "react";
import styles from "./ItemName.module.css";
import { useNameFit } from "../hooks/useNameFit.ts";
import { useLongPressTooltip } from "../hooks/useLongPressTooltip.ts";

interface ItemNameProps {
  name: string;
  onOpen?: () => void;
  /**
   * Дотик відкриває панель, а не картку: кнопка назви отримує `aria-haspopup="dialog"` і цей
   * опис для читача екрана (що станеться після дотику).
   */
  opensDialog?: string;
  /** Займати ширину тексту замість усієї клітинки (наприклад, поруч із позначкою в одному рядку). */
  inline?: boolean;
}

export function ItemName({
  name,
  onOpen,
  opensDialog,
  inline = false,
}: ItemNameProps): React.JSX.Element {
  const { ref: textRef, singleLine, truncated } = useNameFit(name);
  const { tooltipId, open, consumeLongPress, triggerProps } = useLongPressTooltip(truncated);
  const { onKeyDown, ...pointerProps } = triggerProps;
  const descriptionId = useId();
  const describedBy = [truncated && tooltipId, opensDialog !== undefined && descriptionId]
    .filter(Boolean)
    .join(" ");

  const text = (
    <span ref={textRef} className={styles.text} data-single-line={singleLine}>
      {name}
    </span>
  );
  return (
    <span className={styles.wrapper} data-inline={inline || undefined} {...pointerProps}>
      {onOpen ? (
        <button
          type="button"
          className={styles.name}
          aria-haspopup={opensDialog === undefined ? undefined : "dialog"}
          aria-describedby={describedBy || undefined}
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
      {onOpen && opensDialog !== undefined && (
        <span id={descriptionId} className={styles.description}>
          {opensDialog}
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
