import { uk } from "../i18n/uk.ts";
import type { Priority } from "../types/priority.ts";
import type { Status } from "../types/status.ts";
import styles from "./ItemFields.module.css";
import { TruncatedSelect } from "./TruncatedSelect.tsx";

export interface ItemFieldsValues<Category extends string> {
  category: Category;
  quantity: string;
  priority: Priority;
  status: Status;
}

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
        <label className={styles.field}>
          {uk.itemTable.categoryLabel}
          <TruncatedSelect
            value={values.category}
            options={categories}
            disabled={disabled}
            onChange={(category): void => onChange({ category })}
          />
        </label>
        <label className={styles.field}>
          {uk.itemTable.quantityLabel}
          <input
            className={styles.input}
            inputMode="decimal"
            readOnly={disabled}
            value={values.quantity}
            onChange={(event): void => onChange({ quantity: event.currentTarget.value })}
          />
        </label>
      </div>
      <div className={styles.statusRow}>
        <label className={styles.field}>
          {uk.priority.label}
          <TruncatedSelect
            value={values.priority}
            options={priorities}
            disabled={disabled}
            onChange={(priority): void => onChange({ priority })}
          />
        </label>
        <label className={styles.field}>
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
