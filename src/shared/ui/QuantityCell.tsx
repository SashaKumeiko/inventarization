import { useId, useState } from "react";
import styles from "./QuantityCell.module.css";

interface QuantityCellProps {
  name: string;
  label: string;
  quantity: number | null;
  quantityLabel?: string;
  onSave: (id: string, value: string) => string | null;
  id: string;
  /** Клавіатура телефона: дробові кількості — `decimal`, лише цілі — `numeric`. */
  inputMode?: "decimal" | "numeric";
}

/** Поле зберігає чернетку до виходу з поля або натискання Enter. */
export function QuantityCell({
  id,
  name,
  label,
  quantity,
  quantityLabel,
  onSave,
  inputMode = "decimal",
}: QuantityCellProps): React.JSX.Element {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();

  return (
    <div className={styles.cell}>
      <input
        className={styles.input}
        type="text"
        inputMode={inputMode}
        aria-label={`${label} — ${name}`}
        aria-invalid={error !== null}
        aria-describedby={error ? errorId : undefined}
        value={draft ?? quantityLabel ?? ""}
        onFocus={(): void => {
          if (draft === null) {
            setDraft(quantity === null || quantity === 0 ? "" : String(quantity).replace(".", ","));
          }
        }}
        onChange={(event): void => {
          setDraft(event.currentTarget.value);
          setError(null);
        }}
        onBlur={(): void => {
          if (draft !== null) {
            if (draft === "" && quantity === 0) {
              setDraft(null);
              setError(null);
              return;
            }
            const message = onSave(id, draft);
            setError(message);
            if (message === null) {
              setDraft(null);
            }
          }
        }}
        onKeyDown={(event): void => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
      />
      {error && (
        <span id={errorId} className={styles.error} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
