import { useState } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import field from "../../../shared/ui/field.module.css";
import { FormFeedback } from "../../../shared/ui/FormFeedback.tsx";
import { TruncatedSelect } from "../../../shared/ui/TruncatedSelect.tsx";
import type { BelongingInput } from "../types/belonging.ts";
import type { BelongingsSectionView } from "../types/sectionView.ts";
import { selectedCategory } from "../../../shared/utils/selectedCategory.ts";
import styles from "./BelongingForm.module.css";

interface BelongingAddFormProps extends Pick<
  BelongingsSectionView,
  | "texts"
  | "nameMaxLength"
  | "categories"
  | "defaultCategory"
  | "otherCategory"
  | "adding"
  | "addSuccess"
> {
  nameRef: React.RefObject<HTMLInputElement | null>;
  /** Повертає текст помилки (валідація чи відмова сервера) або `null`, якщо річ додано. */
  onAdd: (input: BelongingInput) => Promise<string | null>;
  onClearFeedback: () => void;
}

/**
 * Швидке додавання речі в розділ (REQ-UX-08): лише назва й категорія розділу. Як у запасах: під
 * час збереження кнопка з лоадером; після успіху назва порожня й у фокусі, категорія лишається, а
 * поруч видно підтвердження. «Додати» неактивна, поки назва порожня.
 */
export function BelongingAddForm({
  texts,
  nameMaxLength,
  categories,
  defaultCategory,
  otherCategory,
  adding,
  addSuccess,
  nameRef,
  onAdd,
  onClearFeedback,
}: BelongingAddFormProps): React.JSX.Element {
  const [name, setName] = useState("");
  const [chosenCategory, setChosenCategory] = useState(defaultCategory);
  const [validationError, setValidationError] = useState<string | null>(null);
  // Як у запасах: категорію, яку прибрали, поки форма відкрита, замінює «Інше» (REQ-CAT-06).
  const category = selectedCategory(categories, chosenCategory, otherCategory);

  const handleSubmit = async (): Promise<void> => {
    if (adding) {
      return;
    }
    const invalid = await onAdd({ name, category });
    setValidationError(invalid);
    if (invalid === null) {
      setName("");
      setChosenCategory(category);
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
      <label className={field.label}>
        {texts.categoryLabel}
        <TruncatedSelect
          value={category}
          options={categories}
          disabled={adding}
          onChange={(value): void => {
            setChosenCategory(value);
            setValidationError(null);
          }}
        />
      </label>
      <FormFeedback error={validationError} success={addSuccess} />
      <Button type="submit" loading={adding} disabled={name.trim() === ""}>
        {texts.add}
      </Button>
    </form>
  );
}
