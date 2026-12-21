import { useEffect, useRef, useState } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import field from "../../../shared/ui/field.module.css";
import { FormFeedback } from "../../../shared/ui/FormFeedback.tsx";
import { SettingsOption } from "../../../shared/ui/SettingsOption.tsx";
import { Sheet } from "../../../shared/ui/Sheet.tsx";
import type { TripAddView, TripSectionView } from "../types/tripSectionView.ts";
import styles from "./TripAddToListsSheet.module.css";

interface TripAddToListsSheetProps {
  texts: TripSectionView["texts"];
  add: TripAddView;
  /** Повертає текст помилки або `null`, і тоді панель закривається. */
  onDone: (listIds: readonly string[], quantity: string) => string | null;
  onClose: () => void;
}

/**
 * «Додати в списки» (REQ-TRIP-06): галочки активних списків і кількість; «Готово» додає позицію в
 * усі відмічені одним разом. Списки, де позиція вже є, відмічені й неактивні; якщо вона вже в усіх
 * (чи активних списків немає) — лише пояснення, без кількості й «Готово». Галочки й
 * кількість — стан інтерфейсу до «Готово».
 */
export function TripAddToListsSheet({
  texts,
  add,
  onDone,
  onClose,
}: TripAddToListsSheetProps): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);
  const [checked, setChecked] = useState(
    (): ReadonlySet<string> =>
      new Set(add.lists.filter((list): boolean => list.checked).map(({ id }): string => id)),
  );
  const [quantity, setQuantity] = useState(String(add.quantity));
  const [error, setError] = useState<string | null>(null);

  useEffect((): void => {
    ref.current?.showModal();
  }, []);

  const toggle = (id: string, on: boolean): void => {
    setChecked((current): ReadonlySet<string> => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  return (
    <Sheet ref={ref} title={add.title} closable onClose={onClose}>
      <form
        className={styles.form}
        onSubmit={(event): void => {
          event.preventDefault();
          setError(onDone([...checked], quantity));
        }}
      >
        {add.lists.length === 0 ? (
          <p className={styles.empty}>{texts.noActiveLists}</p>
        ) : (
          <fieldset className={styles.lists}>
            <legend className={styles.legend}>{texts.listsLabel}</legend>
            {add.lists.map((list): React.JSX.Element => (
              <SettingsOption
                key={list.id}
                label={list.label}
                checked={list.inList || checked.has(list.id)}
                disabled={list.inList}
                onChange={(event): void => toggle(list.id, event.currentTarget.checked)}
              />
            ))}
          </fieldset>
        )}
        {add.canAdd ? (
          <>
            <label className={field.label}>
              {texts.quantityLabel}
              <input
                className={field.text}
                inputMode="numeric"
                enterKeyHint="done"
                value={quantity}
                onChange={(event): void => setQuantity(event.currentTarget.value)}
              />
            </label>
            <FormFeedback error={error} />
            <Button type="submit">{texts.done}</Button>
          </>
        ) : (
          add.lists.length > 0 && <p className={styles.empty}>{texts.allInLists}</p>
        )}
      </form>
    </Sheet>
  );
}
