import { useEffect, useRef, useState } from "react";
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
  const nameRef = useRef<HTMLInputElement>(null);

  // Не autoFocus: у новій формі він спрацював би ще до відкриття панелі, і фокус дістався б хрестику.
  useEffect((): void => {
    nameRef.current?.focus();
  }, []);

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
          ref={nameRef}
          className={field.text}
          value={name}
          maxLength={nameMaxLength}
          enterKeyHint="done"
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
