import { Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { uk } from "../i18n/uk.ts";
import type { ItemEditorInput } from "../types/itemChanges.ts";
import type { ItemEditorView } from "../types/itemEditor.ts";
import { hasInputChanges } from "../utils/hasInputChanges.ts";
import { Button } from "./Button.tsx";
import { CloseButton } from "./CloseButton.tsx";
import { FormFeedback } from "./FormFeedback.tsx";
import { ItemFields } from "./ItemFields.tsx";
import field from "./field.module.css";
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
  const [initial] = useState<ItemEditorInput>({
    name: view.name,
    category: view.category,
    status: view.status,
    priority: view.priority,
    quantity: view.quantity === null ? "" : String(view.quantity).replace(".", ","),
  });
  const [values, setValues] = useState<ItemEditorInput>(initial);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect((): void => {
    dialog.current?.showModal();
  }, []);

  return (
    <Sheet ref={dialog} title={uk.itemEditor.title} hideTitle onClose={onClose}>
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
          <div className={styles.actions}>
            <Button
              type="submit"
              className={styles.save}
              disabled={!hasInputChanges(initial, values)}
            >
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
            <CloseButton label={uk.sheet.close} onClick={onClose} />
          </div>
          <FormFeedback error={error} />
          <label className={field.label}>
            {uk.itemTable.nameLabel}
            <input
              className={field.text}
              value={values.name}
              maxLength={view.nameMaxLength}
              onChange={(event): void => setValues({ ...values, name: event.currentTarget.value })}
            />
          </label>
          <ItemFields
            values={values}
            categories={view.categories}
            priorities={view.priorities}
            statuses={view.statuses}
            onChange={(changes): void => setValues({ ...values, ...changes })}
          />
        </form>
      )}
    </Sheet>
  );
}
