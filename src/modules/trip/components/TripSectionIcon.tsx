import { useLongPressTooltip } from "../../../shared/hooks/useLongPressTooltip.ts";
import type { ItemModuleView } from "../../../shared/types/itemModuleView.ts";
import styles from "./TripSectionIcon.module.css";

/**
 * Іконка розділу позиції в «В дорогу» — та сама, що на нижній панелі. Назва розділу — для читача
 * екрана й тултіпом після дотику (наведення на телефоні немає), як `ModuleIcon`.
 */
export function TripSectionIcon({
  label,
  icon: Icon,
}: Pick<ItemModuleView, "label" | "icon">): React.JSX.Element {
  const { tooltipId, open, show, triggerProps } = useLongPressTooltip();

  return (
    <span className={styles.wrapper}>
      <button
        type="button"
        className={styles.icon}
        aria-label={label}
        aria-describedby={tooltipId}
        {...triggerProps}
        onClick={show}
      >
        <Icon aria-hidden="true" />
      </button>
      <span id={tooltipId} role="tooltip" className={styles.tooltip} data-open={open}>
        {label}
      </span>
    </span>
  );
}
