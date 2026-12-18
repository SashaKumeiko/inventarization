import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Button } from "../../ui/Button.tsx";
import type { InventoryListView } from "../types/list.ts";
import styles from "./AddItemForm.module.css";

interface AddItemFormProps<Category extends string> extends Pick<InventoryListView<Category>, "texts" | "nameMaxLength" | "categories"> {
  defaultCategory: Category;
  nameRef: React.RefObject<HTMLInputElement | null>;
  /** Повертає текст помилки або `null`, якщо позицію додано. */
  onAdd: (name: string, category: Category) => string | null;
  onClose: () => void;
}

/**
 * Швидке додавання в панелі: після збереження поле порожнє й у фокусі, категорія лишається
 * вибраною, тож можна додати кілька позицій поспіль. Панель закриває «Готово».
 */
export function AddItemForm<Category extends string>({
  defaultCategory,
  texts,
  nameMaxLength,
  categories,
  nameRef,
  onAdd,
  onClose,
}: AddItemFormProps<Category>): React.JSX.Element {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [validationError, setValidationError] = useState<string | null>(null);

  return (
    <form
      className={styles.form}
      onSubmit={(event): void => {
        event.preventDefault();
        const invalid = onAdd(name, category);
        setValidationError(invalid);
        if (invalid === null) {
          setName("");
        }
        nameRef.current?.focus();
      }}
    >
      <input
        ref={nameRef}
        className={styles.name}
        aria-label={texts.nameLabel}
        placeholder={texts.namePlaceholder}
        autoComplete="off"
        maxLength={nameMaxLength}
        value={name}
        onChange={(event): void => {
          setName(event.currentTarget.value);
          setValidationError(null);
        }}
      />
      <span className={styles.categoryField}>
        <select
          className={styles.category}
          aria-label={texts.categoryLabel}
          value={category}
          onChange={(event): void => {
            const selected = categories[event.currentTarget.selectedIndex];
            if (selected) {
              setCategory(selected.value);
            }
          }}
        >
          {categories.map(({ value, label }): React.JSX.Element => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <ChevronDown className={styles.chevron} aria-hidden />
      </span>
      <Button type="submit">{texts.add}</Button>
      {validationError && (
        <p className={styles.error} role="alert">
          {validationError}
        </p>
      )}
      <Button variant="secondary" className={styles.done} onClick={onClose}>
        {texts.addDone}
      </Button>
    </form>
  );
}
