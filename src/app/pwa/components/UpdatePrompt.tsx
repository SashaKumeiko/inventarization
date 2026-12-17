import { Button } from "../../../shared/ui/Button.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import styles from "./UpdatePrompt.module.css";
import { UpdatePromptViewModel } from "../viewmodels/UpdatePromptViewModel.ts";

interface UpdatePromptProps {
  /** Чи є внизу нижня панель: тоді підказка стоїть над нею. */
  aboveBottomNav: boolean;
}

/**
 * Підказка «Доступна нова версія» внизу екрана. Область `aria-live` існує завжди,
 * щоб читач екрана оголосив підказку, коли вона з'явиться.
 */
export function UpdatePrompt({ aboveBottomNav }: UpdatePromptProps): React.JSX.Element {
  const [view, vm] = useViewModel(UpdatePromptViewModel);
  const regionClass = aboveBottomNav ? `${styles.region} ${styles.aboveBottomNav}` : styles.region;

  return (
    <div className={regionClass} aria-live="polite">
      {view.visible && (
        <div className={styles.prompt}>
          <p className={styles.message}>{view.message}</p>
          <div className={styles.actions}>
            <Button variant="secondary" onClick={vm.dismiss} disabled={view.isUpdating}>
              {view.dismissLabel}
            </Button>
            <Button onClick={vm.applyUpdate} disabled={view.isUpdating}>
              {view.updateLabel}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
