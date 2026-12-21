import type { ComponentProps } from "react";
import { useLongPressTooltip } from "../../../shared/hooks/useLongPressTooltip.ts";
import { Button } from "../../../shared/ui/Button.tsx";
import type { TripMenuAction } from "../types/tripScreenView.ts";
import styles from "./TripActionButton.module.css";

interface TripActionButtonProps extends ComponentProps<typeof Button> {
  action: TripMenuAction;
  /** Край, від якого розкривається тултіп: `end` — для кнопки біля правого краю екрана. */
  tooltipAlign?: "start" | "end";
}

/**
 * Кнопка дії, яка буває неактивною, з підказкою-тултіпом над нею (REQ-TRIP-02, 12, 13).
 * Неактивна — `aria-disabled`, а не `disabled`: така кнопка лишається у фокусі й отримує дотик,
 * тож на телефоні, де немає наведення, дотик показує пояснення замість дії.
 */
export function TripActionButton({
  action,
  tooltipAlign = "start",
  onClick,
  ...rest
}: TripActionButtonProps): React.JSX.Element {
  const { tooltipId, open, show } = useLongPressTooltip(false);
  const hint = action.enabled ? null : action.hint;
  return (
    <span className={styles.action}>
      <Button
        {...rest}
        aria-disabled={!action.enabled}
        aria-describedby={hint === null ? undefined : tooltipId}
        onClick={(event): void => {
          if (action.enabled) {
            onClick?.(event);
          } else {
            show();
          }
        }}
      />
      {hint !== null && (
        <span
          id={tooltipId}
          role="tooltip"
          className={styles.tooltip}
          data-open={open}
          data-align={tooltipAlign}
        >
          {hint}
        </span>
      )}
    </span>
  );
}
