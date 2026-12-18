import { useEffect, useRef, useState } from "react";
import { uk } from "../i18n/uk.ts";
import type { ItemEditorInput } from "../types/itemChanges.ts";
import type { ItemEditorView } from "../types/itemEditor.ts";
import { Button } from "./Button.tsx";
import styles from "./ItemEditorSheet.module.css";
import { Sheet } from "./Sheet.tsx";

interface ItemEditorSheetProps {
  view: ItemEditorView;
  onSave: (values: ItemEditorInput) => string | null;
  onDelete: () => void;
  onClose: () => void;
}

export function ItemEditorSheet({
  view,
  onSave,
  onDelete,
  onClose,
}: ItemEditorSheetProps): React.JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<ItemEditorInput>({
    name: view.name,
    category: view.category,
    status: view.status,
    quantity: view.quantity === null ? "" : String(view.quantity).replace(".", ","),
  });
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect((): void => {
    dialog.current?.showModal();
  }, []);

  return (
    <Sheet ref={dialog} title={uk.itemEditor.title} onClose={onClose}>
      {confirming ? (
        <div className={styles.form}>
          <p>{uk.itemEditor.deleteQuestion}</p>
          <Button variant="secondary" onClick={(): void => setConfirming(false)}>
            {uk.itemEditor.cancel}
          </Button>
          <Button onClick={onDelete}>{uk.itemEditor.confirmDelete}</Button>
        </div>
      ) : (
        <form
          className={styles.form}
          onSubmit={(event): void => {
            event.preventDefault();
            setError(onSave(values));
          }}
        >
          <label className={styles.field}>
            {uk.itemTable.nameLabel}
            <input
              value={values.name}
              maxLength={view.nameMaxLength}
              onChange={(event): void => setValues({ ...values, name: event.currentTarget.value })}
            />
          </label>
          <label className={styles.field}>
            {uk.itemTable.categoryLabel}
            <select
              value={values.category}
              onChange={(event): void =>
                setValues({ ...values, category: event.currentTarget.value })
              }
            >
              {view.categories.map(({ value, label }): React.JSX.Element => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            {uk.itemTable.quantityLabel}
            <input
              inputMode="decimal"
              value={values.quantity}
              onChange={(event): void =>
                setValues({ ...values, quantity: event.currentTarget.value })
              }
            />
          </label>
          <label className={styles.field}>
            {uk.itemTable.statusLabel}
            <select
              value={values.status}
              onChange={(event): void => {
                const status = view.statuses.find(
                  ({ value }): boolean => value === event.currentTarget.value,
                );
                if (status) {
                  setValues({ ...values, status: status.value });
                }
              }}
            >
              {view.statuses.map(({ value, label }): React.JSX.Element => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {error && <p role="alert">{error}</p>}
          <Button type="submit">{uk.itemEditor.save}</Button>
          <Button variant="secondary" onClick={onClose}>
            {uk.itemEditor.cancel}
          </Button>
          <Button
            variant="secondary"
            className={styles.delete}
            onClick={(): void => setConfirming(true)}
          >
            {uk.itemEditor.delete}
          </Button>
        </form>
      )}
    </Sheet>
  );
}
