import { Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { uk } from "../i18n/uk.ts";
import type { ItemEditorInput } from "../types/itemChanges.ts";
import type { ItemEditorView } from "../types/itemEditor.ts";
import { hasInputChanges } from "../utils/hasInputChanges.ts";
import { selectedCategory } from "../utils/selectedCategory.ts";
import { Button } from "./Button.tsx";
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

/**
 * Картка позиції: поля пам'ятають значення з моменту відкриття. Лише невибрану чи сховану категорію
 * показано так, як її дає поточний `view`: каталог може змінитися, поки картка відкрита.
 */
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
  const [edited, setEdited] = useState<ItemEditorInput>(initial);
  const [chosenCategory, setChosenCategory] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const values = {
    ...edited,
    category: selectedCategory(view.categories, chosenCategory, view.category),
  };

  useEffect((): void => {
    dialog.current?.showModal();
  }, []);

  return (
    <Sheet ref={dialog} title={uk.itemEditor.title} closable onClose={onClose}>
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
          <label className={field.label}>
            {uk.itemTable.nameLabel}
            <input
              className={field.text}
              value={values.name}
              maxLength={view.nameMaxLength}
              onChange={(event): void => setEdited({ ...edited, name: event.currentTarget.value })}
            />
          </label>
          <ItemFields
            values={values}
            categories={view.categories}
            priorities={view.priorities}
            statuses={view.statuses}
            onChange={({ category, ...changes }): void => {
              setEdited({ ...edited, ...changes });
              if (category !== undefined) setChosenCategory(category);
            }}
          />
          <FormFeedback error={error} />
          <div className={styles.actions}>
            <Button
              type="submit"
              className={styles.save}
              disabled={!hasInputChanges({ ...initial, category: view.category }, values)}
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
          </div>
        </form>
      )}
    </Sheet>
  );
}
