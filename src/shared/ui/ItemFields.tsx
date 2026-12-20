import { uk } from "../i18n/uk.ts";
import type { ItemFieldsValues } from "../types/itemChanges.ts";
import type { Priority } from "../types/priority.ts";
import type { Status } from "../types/status.ts";
import field from "./field.module.css";
import styles from "./ItemFields.module.css";
import { TruncatedSelect } from "./TruncatedSelect.tsx";

interface ItemFieldsProps<Category extends string> {
  values: ItemFieldsValues<Category>;
  categories: readonly { value: Category; label: string }[];
  priorities: readonly { value: Priority; label: string }[];
  statuses: readonly { value: Status; label: string }[];
  disabled?: boolean;
  onChange: (changes: Partial<ItemFieldsValues<Category>>) => void;
}

/**
 * Поля позиції в картці й у формі додавання: категорія (решта рядка) з кількістю (вузьке поле),
 * під ними потреба й статус порівну.
 */
export function ItemFields<Category extends string>({
  values,
  categories,
  priorities,
  statuses,
  disabled = false,
  onChange,
}: ItemFieldsProps<Category>): React.JSX.Element {
  return (
    <>
      <div className={styles.categoryRow}>
        <label className={field.label}>
          {uk.itemTable.categoryLabel}
          <TruncatedSelect
            value={values.category}
            options={categories}
            disabled={disabled}
            onChange={(category): void => onChange({ category })}
          />
        </label>
        <label className={field.label}>
          {uk.itemTable.quantityLabel}
          <input
            className={`${field.control} ${styles.quantity}`}
            inputMode="decimal"
            readOnly={disabled}
            value={values.quantity}
            onChange={(event): void => onChange({ quantity: event.currentTarget.value })}
          />
        </label>
      </div>
      <div className={styles.statusRow}>
        <label className={field.label}>
          {uk.priority.label}
          <TruncatedSelect
            value={values.priority}
            options={priorities}
            disabled={disabled}
            onChange={(priority): void => onChange({ priority })}
          />
        </label>
        <label className={field.label}>
          {uk.itemTable.statusLabel}
          <TruncatedSelect
            value={values.status}
            options={statuses}
            disabled={disabled}
            onChange={(status): void => onChange({ status })}
          />
        </label>
      </div>
    </>
  );
}
