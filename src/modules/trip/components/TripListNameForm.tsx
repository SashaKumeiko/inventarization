import { useState } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import field from "../../../shared/ui/field.module.css";
import { FormFeedback } from "../../../shared/ui/FormFeedback.tsx";
import type { TripScreenView } from "../types/tripScreenView.ts";
import styles from "./TripListDialog.module.css";

interface TripListNameFormProps {
  texts: TripScreenView["texts"];
  initialName: string;
  submitLabel: string;
  nameMaxLength: number;
  /** Дозволити зберегти незмінене початкове значення (наприклад, для копії з готовою назвою). */
  allowUnchanged?: boolean;
  /** Повертає текст помилки або `null`, і тоді панель закривається. */
  onSave: (name: string) => string | null;
}

/** Назва нового чи перейменованого списку; текст у полі — до збереження. */
export function TripListNameForm({
  texts,
  initialName,
  submitLabel,
  nameMaxLength,
  allowUnchanged = false,
  onSave,
}: TripListNameFormProps): React.JSX.Element {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className={styles.actions}
      onSubmit={(event): void => {
        event.preventDefault();
        setError(onSave(name));
      }}
    >
      <label className={field.label}>
        {texts.nameLabel}
        <input
          className={field.text}
          value={name}
          maxLength={nameMaxLength}
          enterKeyHint="done"
          // Крок «Перейменувати» замінює кнопку меню, і фокус упав би на <body>: ставимо його в поле.
          // oxlint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          onChange={(event): void => setName(event.currentTarget.value)}
        />
      </label>
      <FormFeedback error={error} />
      <Button
        type="submit"
        disabled={!allowUnchanged && name === initialName && initialName !== ""}
      >
        {submitLabel}
      </Button>
    </form>
  );
}
