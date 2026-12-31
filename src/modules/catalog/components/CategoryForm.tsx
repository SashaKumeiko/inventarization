import { useState } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import type { CatalogDialogView, SectionsView } from "../types/sectionsView.ts";
import { NameField } from "./NameField.tsx";
import styles from "./SectionForm.module.css";

interface CategoryFormProps {
  texts: SectionsView["texts"];
  dialog: Extract<CatalogDialogView, { kind: "category" }>;
  /** Повертає текст помилки або `null`, і тоді панель закривається. */
  onSave: (name: string) => string | null;
}

/** Назва нової чи перейменованої категорії (REQ-CAT-05); колір добирається сам. */
export function CategoryForm({ texts, dialog, onSave }: CategoryFormProps): React.JSX.Element {
  const [name, setName] = useState(dialog.name);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className={styles.form}
      onSubmit={(event): void => {
        event.preventDefault();
        setError(onSave(name));
      }}
    >
      <NameField
        label={texts.nameLabel}
        value={name}
        error={error}
        onChange={(value): void => {
          setName(value);
          setError(null);
        }}
      />
      <Button type="submit" disabled={!dialog.isNew && name === dialog.name}>
        {dialog.submitLabel}
      </Button>
    </form>
  );
}
