import { Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import field from "../../../shared/ui/field.module.css";
import { FormFeedback } from "../../../shared/ui/FormFeedback.tsx";
import { Sheet } from "../../../shared/ui/Sheet.tsx";
import { TruncatedSelect } from "../../../shared/ui/TruncatedSelect.tsx";
import type { BelongingInput } from "../types/belonging.ts";
import type { BelongingEditorView, BelongingsSectionView } from "../types/sectionView.ts";
import { selectedCategory } from "../../../shared/utils/selectedCategory.ts";
import styles from "./BelongingForm.module.css";

interface BelongingEditorSheetProps extends Pick<
  BelongingsSectionView,
  "texts" | "nameMaxLength" | "categories"
> {
  editor: BelongingEditorView;
  /** Повертає текст помилки назви або `null`, і тоді картка закривається. */
  onSave: (input: BelongingInput) => string | null;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => void;
  onClose: () => void;
}

/**
 * Картка речі: назва й категорія розділу (у документів — лише вони, REQ-BEL-05), «Зберегти»
 * активна, коли щось змінено; кошик питає підтвердження. Без статусу, потреби й кількості, тож не
 * `ItemEditorSheet` запасів, а ті самі `Sheet`, поля й стилі.
 */
export function BelongingEditorSheet({
  texts,
  nameMaxLength,
  categories,
  editor,
  onSave,
  onRequestDelete,
  onCancelDelete,
  onDelete,
  onClose,
}: BelongingEditorSheetProps): React.JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null);
  const [initialName] = useState(editor.name);
  const [name, setName] = useState(initialName);
  const [chosenCategory, setChosenCategory] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const category = selectedCategory(categories, chosenCategory, editor.category);
  const changed = name !== initialName || category !== editor.category;

  useEffect((): void => {
    dialog.current?.showModal();
  }, []);

  return (
    <Sheet ref={dialog} title={texts.editorTitle} closable onClose={onClose}>
      {editor.confirmingDelete ? (
        <div className={styles.form}>
          <p>{editor.deleteQuestion}</p>
          <Button variant="secondary" onClick={onCancelDelete}>
            {texts.cancel}
          </Button>
          <Button onClick={onDelete}>{texts.confirmDelete}</Button>
        </div>
      ) : (
        <form
          className={styles.form}
          onSubmit={(event): void => {
            event.preventDefault();
            setError(onSave({ name, category }));
          }}
        >
          <label className={field.label}>
            {texts.nameLabel}
            <input
              className={field.text}
              value={name}
              maxLength={nameMaxLength}
              onChange={(event): void => setName(event.currentTarget.value)}
            />
          </label>
          <label className={field.label}>
            {texts.categoryLabel}
            <TruncatedSelect value={category} options={categories} onChange={setChosenCategory} />
          </label>
          <FormFeedback error={error} />
          <div className={styles.actions}>
            <Button type="submit" className={styles.save} disabled={!changed}>
              {texts.save}
            </Button>
            <Button
              variant="secondary"
              className={styles.delete}
              aria-label={texts.delete}
              onClick={onRequestDelete}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
