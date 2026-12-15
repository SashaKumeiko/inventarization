import { Button } from "../../../shared/ui/Button.tsx";
import styles from "./UpdatePrompt.module.css";
import { useUpdatePromptViewModel } from "../viewmodels/useUpdatePromptViewModel.ts";

/**
 * Підказка «Доступна нова версія» над нижньою навігацією. Область `aria-live` існує
 * завжди, щоб читач екрана оголосив підказку, коли вона з'явиться.
 */
export function UpdatePrompt() {
  const { visible, isUpdating, message, updateLabel, dismissLabel, onUpdate, onDismiss } =
    useUpdatePromptViewModel();

  return (
    <div className={styles.region} aria-live="polite">
      {visible && (
        <div className={styles.prompt}>
          <p className={styles.message}>{message}</p>
          <div className={styles.actions}>
            <Button variant="secondary" onClick={onDismiss} disabled={isUpdating}>
              {dismissLabel}
            </Button>
            <Button onClick={onUpdate} disabled={isUpdating}>
              {updateLabel}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
