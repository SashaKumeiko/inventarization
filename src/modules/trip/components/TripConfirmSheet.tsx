import { useEffect, useRef } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import { Sheet } from "../../../shared/ui/Sheet.tsx";
import styles from "./TripConfirmSheet.module.css";

interface TripConfirmSheetProps {
  title: string;
  question: string;
  cancel: string;
  confirm: string;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Підтвердження дії розділу: «Точно не беремо?» (REQ-TRIP-06, 07) чи «Очистити відмітки?»
 * (REQ-TRIP-09). Лише кнопка дії щось змінює; «Скасувати», хрестик, Escape чи дотик поза панеллю —
 * ні.
 */
export function TripConfirmSheet({
  title,
  question,
  cancel,
  confirm,
  onConfirm,
  onClose,
}: TripConfirmSheetProps): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect((): void => {
    ref.current?.showModal();
  }, []);

  return (
    <Sheet ref={ref} title={title} closable onClose={onClose}>
      <div className={styles.actions}>
        <p className={styles.question}>{question}</p>
        {/* Безпечна дія у фокусі: випадкове Enter нічого не змінює. */}
        {/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
        <Button variant="secondary" autoFocus onClick={onClose}>
          {cancel}
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {confirm}
        </Button>
      </div>
    </Sheet>
  );
}
