import { X } from "lucide-react";
import { useId, type ReactNode, type RefObject } from "react";
import styles from "./Sheet.module.css";

interface SheetProps {
  /** Відкриває власник: `ref.current?.showModal()`. */
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  children: ReactNode;
  onClose?: () => void;
  /** Підпис хрестика в правому верхньому куті; без нього хрестика немає. */
  closeLabel?: string;
}

/**
 * Панель по центру екрана. Рідний `<dialog>` сам тримає фокус усередині, повертає його на кнопку
 * й закривається клавішею Escape; `closedby` — ще й дотиком поза панеллю там, де браузер це вміє.
 */
export function Sheet({
  ref,
  title,
  children,
  onClose,
  closeLabel,
}: SheetProps): React.JSX.Element {
  const titleId = useId();

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className={styles.panel}
      aria-labelledby={titleId}
      closedby="any"
    >
      <div className={styles.content}>
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {closeLabel && (
            <button
              type="button"
              className={styles.close}
              aria-label={closeLabel}
              onClick={(): void => ref.current?.close()}
            >
              <X aria-hidden="true" />
            </button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}
