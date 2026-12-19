import { Settings } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { Button } from "./Button.tsx";
import { Sheet } from "./Sheet.tsx";
import styles from "./TableSettings.module.css";

interface TableSettingsProps {
  openLabel: string;
  title: string;
  columnsLabel: string;
  doneLabel: string;
  /** Рядки стовпців — `SettingsOption`. */
  children: ReactNode;
  filters?: ReactNode;
}

/** Шестерня й панель: стовпці таблиці. */
export function TableSettings({
  openLabel,
  title,
  columnsLabel,
  doneLabel,
  children,
  filters,
}: TableSettingsProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);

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
      <Sheet ref={dialogRef} title={title}>
        <form method="dialog" className={styles.form}>
          <fieldset className={styles.group}>
            <legend>{columnsLabel}</legend>
            {children}
          </fieldset>
          {filters && <div className={styles.filters}>{filters}</div>}
          <Button type="submit">{doneLabel}</Button>
        </form>
      </Sheet>
    </>
  );
}
