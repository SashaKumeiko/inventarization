import { useEffect, useId, useRef } from "react";
import field from "../../../shared/ui/field.module.css";
import { FormFeedback } from "../../../shared/ui/FormFeedback.tsx";

interface NameFieldProps {
  label: string;
  value: string;
  error: string | null;
  onChange: (value: string) => void;
}

/**
 * Назва розділу чи категорії, одразу у фокусі. Довжину поле не обмежує: задовгу пояснює
 * повідомлення під ним, а не мовчазне обрізання вставленого тексту.
 */
export function NameField({ label, value, error, onChange }: NameFieldProps): React.JSX.Element {
  const errorId = useId();
  const ref = useRef<HTMLInputElement>(null);

  // Не autoFocus: у новій формі він спрацював би ще до відкриття панелі, і фокус дістався б хрестику.
  useEffect((): void => {
    ref.current?.focus();
  }, []);

  return (
    <>
      <label className={field.label}>
        {label}
        <input
          ref={ref}
          className={field.text}
          value={value}
          autoComplete="off"
          enterKeyHint="done"
          aria-invalid={error !== null}
          aria-describedby={errorId}
          onChange={(event): void => onChange(event.currentTarget.value)}
        />
      </label>
      <div id={errorId}>
        <FormFeedback error={error} />
      </div>
    </>
  );
}
