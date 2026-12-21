import { useEffect, useRef } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import { Sheet } from "../../../shared/ui/Sheet.tsx";
import type { TripSectionView } from "../types/tripSectionView.ts";
import styles from "./TripRemoveSheet.module.css";

interface TripRemoveSheetProps {
  texts: TripSectionView["texts"];
  question: string;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * «Точно не беремо?» (REQ-TRIP-06): лише «Не беремо» прибирає позицію зі списку; «Скасувати»,
 * хрестик, Escape чи дотик поза панеллю нічого не змінюють.
 */
export function TripRemoveSheet({
  texts,
  question,
  onConfirm,
  onClose,
}: TripRemoveSheetProps): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect((): void => {
    ref.current?.showModal();
  }, []);

  return (
    <Sheet ref={ref} title={texts.removeTitle} closable onClose={onClose}>
      <div className={styles.actions}>
        <p className={styles.question}>{question}</p>
        {/* Безпечна дія у фокусі: випадкове Enter нічого не прибирає. */}
        {/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
        <Button variant="secondary" autoFocus onClick={onClose}>
          {texts.cancel}
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {texts.remove}
        </Button>
      </div>
    </Sheet>
  );
}
