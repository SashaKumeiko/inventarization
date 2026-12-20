import { useState } from "react";
import { uk } from "../../i18n/uk.ts";
import type { ItemEditorInput, ItemFieldsValues } from "../../types/itemChanges.ts";
import { Button } from "../../ui/Button.tsx";
import { CloseButton } from "../../ui/CloseButton.tsx";
import field from "../../ui/field.module.css";
import { FormFeedback } from "../../ui/FormFeedback.tsx";
import { ItemFields } from "../../ui/ItemFields.tsx";
import type { InventoryListView } from "../types/list.ts";
import styles from "./AddItemForm.module.css";

interface AddItemFormProps<Category extends string> extends Pick<
  InventoryListView<Category>,
  | "texts"
  | "nameMaxLength"
  | "addDefaults"
  | "categories"
  | "statuses"
  | "priorities"
  | "adding"
  | "addSuccess"
> {
  nameRef: React.RefObject<HTMLInputElement | null>;
  /** Повертає текст помилки (валідація чи відмова сервера) або `null`, якщо позицію додано. */
  onAdd: (input: ItemEditorInput<Category>) => Promise<string | null>;
  onClearFeedback: () => void;
  onClose: () => void;
}

/**
 * Швидке додавання в панелі: під час збереження кнопка показує лоадер; після успішного збереження
 * назва порожня й у фокусі, кількість знову початкова, категорія, потреба й статус лишаються
 * вибраними, а поруч видно підтвердження. «Додати» — угорі, як «Зберегти» в картці позиції, і
 * неактивна, поки назва порожня. Поля розкладені, як у картці.
 */
export function AddItemForm<Category extends string>({
  texts,
  nameMaxLength,
  addDefaults,
  categories,
  statuses,
  priorities,
  adding,
  addSuccess,
  nameRef,
  onAdd,
  onClearFeedback,
  onClose,
}: AddItemFormProps<Category>): React.JSX.Element {
  const [name, setName] = useState("");
  const [fields, setFields] = useState<ItemFieldsValues<Category>>(addDefaults);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (): Promise<void> => {
    if (adding) {
      return;
    }
    const invalid = await onAdd({ ...fields, name });
    setValidationError(invalid);
    if (invalid === null) {
      setName("");
      setFields({ ...fields, quantity: addDefaults.quantity });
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
      <div className={styles.actions}>
        <Button type="submit" className={styles.add} loading={adding} disabled={name.trim() === ""}>
          {texts.add}
        </Button>
        <CloseButton label={uk.sheet.close} onClick={onClose} />
      </div>
      <FormFeedback error={validationError} success={addSuccess} />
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
          setFields({ ...fields, ...changes });
          setValidationError(null);
        }}
      />
      <Button variant="secondary" onClick={onClose}>
        {uk.sheet.close}
      </Button>
    </form>
  );
}
