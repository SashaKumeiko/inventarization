import { Copy } from "lucide-react";
import { useLongPressTooltip } from "../../../shared/hooks/useLongPressTooltip.ts";
import { Button } from "../../../shared/ui/Button.tsx";
import type { TripMenuAction } from "../types/tripScreenView.ts";
import styles from "./TripActionButton.module.css";

interface TripCopyButtonProps {
  label: string;
  action: TripMenuAction;
  className?: string;
  onClick: () => void;
}

/**
 * Іконка копіювання архівного списку в новий активний. На телефоні немає hover, тож підпис
 * (або причина неактивності, коли активних 10) показується тултіпом на довгий дотик (або на
 * звичайний дотик, коли кнопка неактивна).
 */
export function TripCopyButton({
  label,
  action,
  className,
  onClick,
}: TripCopyButtonProps): React.JSX.Element {
  const { tooltipId, open, show, consumeLongPress, triggerProps } = useLongPressTooltip();
  const { onKeyDown, ...pointerProps } = triggerProps;
  const tooltipText = action.enabled ? label : (action.hint ?? label);

  return (
    <span className={styles.action} {...pointerProps}>
      <Button
        variant="secondary"
        className={className}
        aria-label={label}
        aria-haspopup={action.enabled ? "dialog" : undefined}
        aria-disabled={action.enabled ? undefined : true}
        aria-describedby={tooltipId}
        onKeyDown={onKeyDown}
        onClick={(event): void => {
          if (consumeLongPress()) {
            event.preventDefault();
            return;
          }
          if (action.enabled) {
            onClick();
          } else {
            show();
          }
        }}
      >
        <Copy aria-hidden="true" />
      </Button>
      <span
        id={tooltipId}
        role="tooltip"
        className={styles.tooltip}
        data-align="end"
        data-open={open}
      >
        {tooltipText}
      </span>
    </span>
  );
}
