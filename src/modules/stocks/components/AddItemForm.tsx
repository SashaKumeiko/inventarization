import { useState } from "react";
import type { ItemEditorInput, ItemFieldsValues } from "../../../shared/types/itemChanges.ts";
import { Button } from "../../../shared/ui/Button.tsx";
import field from "../../../shared/ui/field.module.css";
import { FormFeedback } from "../../../shared/ui/FormFeedback.tsx";
import { ItemFields } from "../../../shared/ui/ItemFields.tsx";
import { selectedCategory } from "../../../shared/utils/selectedCategory.ts";
import type { StocksSectionView } from "../types/sectionView.ts";
import styles from "./AddItemForm.module.css";

interface AddItemFormProps extends Pick<
  StocksSectionView,
  | "texts"
  | "nameMaxLength"
  | "addDefaults"
  | "otherCategory"
  | "categories"
  | "statuses"
  | "priorities"
  | "adding"
  | "addSuccess"
> {
  nameRef: React.RefObject<HTMLInputElement | null>;
  /** Повертає текст помилки (валідація чи відмова сервера) або `null`, якщо позицію додано. */
  onAdd: (input: ItemEditorInput) => Promise<string | null>;
  onClearFeedback: () => void;
}

/**
 * Швидке додавання в панелі: під час збереження кнопка показує лоадер; після успішного збереження
 * назва порожня й у фокусі, кількість знову початкова, категорія, потреба й статус лишаються
 * вибраними, а поруч видно підтвердження. «Додати» — внизу, як «Зберегти» в картці позиції, і
 * неактивна, поки назва порожня. Поля розкладені, як у картці.
 */
export function AddItemForm({
  texts,
  nameMaxLength,
  addDefaults,
  otherCategory,
  categories,
  statuses,
  priorities,
  adding,
  addSuccess,
  nameRef,
  onAdd,
  onClearFeedback,
}: AddItemFormProps): React.JSX.Element {
  const [name, setName] = useState("");
  const [edited, setEdited] = useState<ItemFieldsValues>(addDefaults);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Вибрану категорію могли прибрати, поки форма відкрита: її позиції тепер в «Інше» (REQ-CAT-06).
  const fields = {
    ...edited,
    category: selectedCategory(categories, edited.category, otherCategory),
  };

  const handleSubmit = async (): Promise<void> => {
    if (adding) {
      return;
    }
    const invalid = await onAdd({ ...fields, name });
    setValidationError(invalid);
    if (invalid === null) {
      setName("");
      setEdited({ ...fields, quantity: addDefaults.quantity });
    }
    nameRef.current?.focus();
  };

  return (
    <form
      className={styles.form}
      onSubmit={(event): void => {
        event.preventDefault();
        void handleSubmit();
      }}
    >
      <input
        ref={nameRef}
        className={field.text}
        aria-label={texts.nameLabel}
        placeholder={texts.namePlaceholder}
        autoComplete="off"
        maxLength={nameMaxLength}
        readOnly={adding}
        value={name}
        onChange={(event): void => {
          setName(event.currentTarget.value);
          setValidationError(null);
          onClearFeedback();
        }}
      />
      <ItemFields
        values={fields}
        categories={categories}
        priorities={priorities}
        statuses={statuses}
        disabled={adding}
        onChange={(changes): void => {
          setEdited({ ...fields, ...changes });
          setValidationError(null);
        }}
      />
      <FormFeedback error={validationError} success={addSuccess} />
      <Button type="submit" loading={adding} disabled={name.trim() === ""}>
        {texts.add}
      </Button>
    </form>
  );
}
