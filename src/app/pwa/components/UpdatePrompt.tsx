import { Button } from "../../../shared/ui/Button.tsx";
import styles from "./UpdatePrompt.module.css";
import { useUpdatePromptViewModel } from "../viewmodels/useUpdatePromptViewModel.ts";

interface UpdatePromptProps {
  /** Чи є внизу нижня панель: тоді підказка стоїть над нею. */
  aboveBottomNav: boolean;
}

/**
 * Підказка «Доступна нова версія» внизу екрана. Область `aria-live` існує завжди,
 * щоб читач екрана оголосив підказку, коли вона з'явиться.
 */
export function UpdatePrompt({ aboveBottomNav }: UpdatePromptProps) {
  const { visible, isUpdating, message, updateLabel, dismissLabel, onUpdate, onDismiss } =
    useUpdatePromptViewModel();
  const regionClass = aboveBottomNav ? `${styles.region} ${styles.aboveBottomNav}` : styles.region;

  return (
    <div className={regionClass} aria-live="polite">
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
