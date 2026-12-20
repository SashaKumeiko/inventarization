import { useId, type ReactNode, type RefObject } from "react";
import { uk } from "../i18n/uk.ts";
import { CloseButton } from "./CloseButton.tsx";
import styles from "./Sheet.module.css";

interface SheetProps {
  /** Відкриває власник: `ref.current?.showModal()`. */
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  children: ReactNode;
  /** Викликається, хоч би як панель закрили: хрестиком, Escape чи дотиком поза нею. */
  onClose?: () => void;
  /** Хрестик праворуч від заголовка. */
  closable?: boolean;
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
  closable = false,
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
          {closable && (
            <CloseButton label={uk.sheet.close} onClick={(): void => ref.current?.close()} />
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}
