import { useId, type ReactNode, type RefObject } from "react";
import styles from "./Sheet.module.css";

interface SheetProps {
  /** Відкриває власник: `ref.current?.showModal()`. */
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  children: ReactNode;
  onClose?: () => void;
  /**
   * Заголовок лише для читача екрана: панель зрозуміла з вмісту, а верхній рядок із кнопками
   * й хрестиком (`CloseButton`) малює сама форма.
   */
  hideTitle?: boolean;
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
  hideTitle = false,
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
        <h2 id={titleId} className={hideTitle ? styles.hiddenTitle : styles.title}>
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
