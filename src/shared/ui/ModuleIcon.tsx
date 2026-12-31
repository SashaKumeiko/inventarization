import type { ItemModuleView } from "../types/itemModuleView.ts";
import styles from "./ModuleIcon.module.css";
import { useLongPressTooltip } from "../hooks/useLongPressTooltip.ts";

/** Іконка розділу позиції; назва — тултіпом після довгого дотику. Свій колір мають лише вбудовані розділи. */
export function ModuleIcon({ id, label, icon: Icon }: ItemModuleView): React.JSX.Element {
  const { tooltipId, open, consumeLongPress, triggerProps } = useLongPressTooltip();

  return (
    <span className={styles.wrapper}>
      <button
        type="button"
        className={styles.icon}
        data-module={id}
        aria-label={label}
        aria-describedby={tooltipId}
        {...triggerProps}
        onClick={(event): void => {
          if (consumeLongPress()) {
            event.preventDefault();
            event.stopPropagation();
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
