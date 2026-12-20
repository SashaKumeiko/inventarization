import { Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { uk } from "../i18n/uk.ts";
import type { ItemEditorInput } from "../types/itemChanges.ts";
import type { ItemEditorView } from "../types/itemEditor.ts";
import { Button } from "./Button.tsx";
import styles from "./ItemEditorSheet.module.css";
import { Sheet } from "./Sheet.tsx";
import { TruncatedSelect } from "./TruncatedSelect.tsx";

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
    priority: view.priority,
    quantity: view.quantity === null ? "" : String(view.quantity).replace(".", ","),
  });
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect((): void => {
    dialog.current?.showModal();
  }, []);

  return (
    <Sheet
      ref={dialog}
      title={uk.itemEditor.title}
      closeLabel={uk.itemEditor.close}
      onClose={onClose}
    >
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
          <div className={styles.categoryRow}>
            <label className={styles.field}>
              {uk.itemTable.categoryLabel}
              <TruncatedSelect
                value={values.category}
                options={view.categories}
                onChange={(category): void => setValues({ ...values, category })}
              />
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
          </div>
          <div className={styles.statusRow}>
            <label className={styles.field}>
              {uk.priority.label}
              <TruncatedSelect
                value={values.priority}
                options={view.priorities}
                onChange={(priority): void => setValues({ ...values, priority })}
              />
            </label>
            <label className={styles.field}>
              {uk.itemTable.statusLabel}
              <TruncatedSelect
                value={values.status}
                options={view.statuses}
                onChange={(status): void => setValues({ ...values, status })}
              />
            </label>
          </div>
          {error && <p role="alert">{error}</p>}
          <div className={styles.actions}>
            <Button type="submit" className={styles.save}>
              {uk.itemEditor.save}
            </Button>
            <Button
              variant="secondary"
              className={styles.delete}
              aria-label={uk.itemEditor.delete}
              onClick={(): void => setConfirming(true)}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
