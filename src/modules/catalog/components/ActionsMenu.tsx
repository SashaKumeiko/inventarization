import { Fragment, useId } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import type { MenuActionId, MenuActionView } from "../types/sectionsView.ts";
import styles from "./ActionsMenu.module.css";

interface ActionsMenuProps {
  actions: readonly MenuActionView[];
  onAction: (id: MenuActionId) => void;
}

/**
 * Дії меню [⋯]. Неактивна — `aria-disabled`, а не `disabled`: кнопка, яка стала неактивною після
 * дотику до неї, лишається у фокусі. Причину видно під нею.
 */
export function ActionsMenu({ actions, onAction }: ActionsMenuProps): React.JSX.Element {
  const hintId = useId();
  return (
    <div className={styles.actions}>
      {actions.map(({ id, label, enabled, hint }): React.JSX.Element => (
        <Fragment key={id}>
          <Button
            variant={id === "delete" ? "danger" : "secondary"}
            aria-disabled={!enabled}
            aria-describedby={hint === null ? undefined : `${hintId}-${id}`}
            onClick={(): void => {
              if (enabled) onAction(id);
            }}
          >
            {label}
          </Button>
          {hint !== null && (
            <p id={`${hintId}-${id}`} className={styles.hint}>
              {hint}
            </p>
          )}
        </Fragment>
      ))}
    </div>
  );
}
