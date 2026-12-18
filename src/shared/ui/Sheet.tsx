import { useId, type ReactNode, type RefObject } from "react";
import styles from "./Sheet.module.css";

interface SheetProps {
  /** Відкриває власник: `ref.current?.showModal()`. */
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  children: ReactNode;
  onClose?: () => void;
}

/**
 * Панель по центру екрана. Рідний `<dialog>` сам тримає фокус усередині, повертає його на кнопку
 * й закривається клавішею Escape; `closedby` — ще й дотиком поза панеллю там, де браузер це вміє.
 */
export function Sheet({ ref, title, children, onClose }: SheetProps): React.JSX.Element {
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
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
