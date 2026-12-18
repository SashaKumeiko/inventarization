import { Settings } from "lucide-react";
import { useId, useRef, type ReactNode } from "react";
import { Button } from "./Button.tsx";
import styles from "./TableSettings.module.css";

interface TableSettingsProps {
  openLabel: string;
  title: string;
  columnsLabel: string;
  doneLabel: string;
  /** Рядки стовпців — `SettingsOption`. */
  children: ReactNode;
}

/**
 * Шестерня й панель знизу: стовпці таблиці. Рідний `<dialog>` сам тримає фокус
 * усередині, повертає його на кнопку й закривається клавішею Escape; `closedby` — ще й дотиком
 * поза панеллю там, де браузер це вміє.
 */
export function TableSettings({
  openLabel,
  title,
  columnsLabel,
  doneLabel,
  children,
}: TableSettingsProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <Button
        variant="secondary"
        className={styles.open}
        aria-label={openLabel}
        aria-haspopup="dialog"
        onClick={(): void => dialogRef.current?.showModal()}
      >
        <Settings aria-hidden="true" />
      </Button>
      <dialog ref={dialogRef} className={styles.panel} aria-labelledby={titleId} closedby="any">
        <form method="dialog" className={styles.form}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <fieldset className={styles.group}>
            <legend>{columnsLabel}</legend>
            {children}
          </fieldset>
          <Button type="submit">{doneLabel}</Button>
        </form>
      </dialog>
    </>
  );
}
