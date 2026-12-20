import { X } from "lucide-react";
import styles from "./CloseButton.module.css";

interface CloseButtonProps {
  label: string;
  onClick: () => void;
}

/** Хрестик закриття панелі: зона дотику 44×44, значок притиснутий до правого краю. */
export function CloseButton({ label, onClick }: CloseButtonProps): React.JSX.Element {
  return (
    <button type="button" className={styles.close} aria-label={label} onClick={onClick}>
      <X aria-hidden="true" />
    </button>
  );
}
