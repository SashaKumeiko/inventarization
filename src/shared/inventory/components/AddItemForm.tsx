import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import type { Status } from "../../types/status.ts";
import { Button } from "../../ui/Button.tsx";
import type { InventoryListView } from "../types/list.ts";
import styles from "./AddItemForm.module.css";

interface AddItemFormProps<Category extends string> extends Pick<
  InventoryListView<Category>,
  "texts" | "nameMaxLength" | "categories" | "statuses" | "adding" | "addSuccess"
> {
  defaultCategory: Category;
  nameRef: React.RefObject<HTMLInputElement | null>;
  /** Повертає текст помилки (валідація чи відмова сервера) або `null`, якщо позицію додано. */
  onAdd: (name: string, category: Category, status: Status) => Promise<string | null>;
  onClearFeedback: () => void;
  onClose: () => void;
}

/**
 * Швидке додавання в панелі: під час збереження кнопка показує лоадер; після успішного збереження
 * поле порожнє й у фокусі, категорія та статус лишаються вибраними, а поруч видно підтвердження.
 * Панель закриває «Готово».
 */
export function AddItemForm<Category extends string>({
  defaultCategory,
  texts,
  nameMaxLength,
  categories,
  statuses,
  adding,
  addSuccess,
  nameRef,
  onAdd,
  onClearFeedback,
  onClose,
}: AddItemFormProps<Category>): React.JSX.Element {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [status, setStatus] = useState<Status>("ok");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (): Promise<void> => {
    if (adding) {
      return;
    }
    const invalid = await onAdd(name, category, status);
    setValidationError(invalid);
    if (invalid === null) {
      setName("");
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
      <span className={styles.selectField}>
        <select
          className={styles.select}
          aria-label={texts.categoryLabel}
          disabled={adding}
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
      <span className={styles.selectField}>
        <select
          className={styles.select}
          aria-label={texts.statusLabel}
          disabled={adding}
          value={status}
          onChange={(event): void => {
            const selected = statuses[event.currentTarget.selectedIndex];
            if (selected) {
              setStatus(selected.value);
            }
          }}
        >
          {statuses.map(({ value, label }): React.JSX.Element => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <ChevronDown className={styles.chevron} aria-hidden />
      </span>
      <Button type="submit" className={styles.submit} loading={adding}>
        {texts.add}
      </Button>
      <div className={styles.feedback}>
        {validationError ? (
          <p className={styles.error} role="alert">
            <span className={styles.feedbackText}>{validationError}</span>
          </p>
        ) : (
          <output className={addSuccess ? styles.success : styles.feedbackEmpty}>
            {addSuccess && (
              <>
                <Check className={styles.successIcon} aria-hidden="true" />
                <span className={styles.feedbackText}>{addSuccess}</span>
              </>
            )}
          </output>
        )}
      </div>
      <Button variant="secondary" className={styles.done} onClick={onClose}>
        {texts.addDone}
      </Button>
    </form>
  );
}
