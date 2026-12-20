import { useState } from "react";
import { PRIORITY_NECESSARY } from "../../consts/priority.ts";
import type { Priority } from "../../types/priority.ts";
import type { Status } from "../../types/status.ts";
import { Button } from "../../ui/Button.tsx";
import { FormFeedback } from "../../ui/FormFeedback.tsx";
import { ItemFields, type ItemFieldsValues } from "../../ui/ItemFields.tsx";
import type { InventoryListView } from "../types/list.ts";
import styles from "./AddItemForm.module.css";

const DEFAULT_QUANTITY = "1";

interface AddItemFormProps<Category extends string> extends Pick<
  InventoryListView<Category>,
  "texts" | "nameMaxLength" | "categories" | "statuses" | "priorities" | "adding" | "addSuccess"
> {
  defaultCategory: Category;
  nameRef: React.RefObject<HTMLInputElement | null>;
  /** Повертає текст помилки (валідація чи відмова сервера) або `null`, якщо позицію додано. */
  onAdd: (
    name: string,
    category: Category,
    status: Status,
    priority: Priority,
    quantity: string,
  ) => Promise<string | null>;
  onClearFeedback: () => void;
  onClose: () => void;
}

/**
 * Швидке додавання в панелі: під час збереження кнопка показує лоадер; після успішного збереження
 * назва порожня й у фокусі, кількість знову 1, категорія, потреба й статус лишаються вибраними,
 * а поруч видно підтвердження. Поля розкладені, як у картці позиції.
 */
export function AddItemForm<Category extends string>({
  defaultCategory,
  texts,
  nameMaxLength,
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
  const [fields, setFields] = useState<ItemFieldsValues<Category>>({
    category: defaultCategory,
    quantity: DEFAULT_QUANTITY,
    priority: PRIORITY_NECESSARY,
    status: "ok",
  });
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (): Promise<void> => {
    if (adding) {
      return;
    }
    const { category, status, priority, quantity } = fields;
    const invalid = await onAdd(name, category, status, priority, quantity);
    setValidationError(invalid);
    if (invalid === null) {
      setName("");
      setFields({ ...fields, quantity: DEFAULT_QUANTITY });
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
        className={styles.name}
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
      <Button type="submit" loading={adding}>
        {texts.add}
      </Button>
      <FormFeedback error={validationError} success={addSuccess} />
      <Button variant="secondary" onClick={onClose}>
        {texts.addDone}
      </Button>
    </form>
  );
}
