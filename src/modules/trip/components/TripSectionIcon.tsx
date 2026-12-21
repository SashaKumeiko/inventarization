import { useLongPressTooltip } from "../../../shared/hooks/useLongPressTooltip.ts";
import { TRIP_SECTION_ICONS } from "../consts/sectionIcons.ts";
import type { TripSection } from "../types/sections.ts";
import styles from "./TripSectionIcon.module.css";

interface TripSectionIconProps {
  section: TripSection;
  label: string;
}

/**
 * Іконка розділу позиції в «В дорогу» — та сама, що на нижній панелі. Назва розділу — для читача
 * екрана й тултіпом після дотику (наведення на телефоні немає), як `ModuleIcon`.
 */
export function TripSectionIcon({ section, label }: TripSectionIconProps): React.JSX.Element {
  const { tooltipId, open, show, triggerProps } = useLongPressTooltip();
  const Icon = TRIP_SECTION_ICONS[section];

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
