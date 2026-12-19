import { Column } from "../consts/tableSort.ts";
import type { TagTone } from "../types/badgeTone.ts";
import type { Status } from "../types/status.ts";
import type { Priority } from "../types/priority.ts";
import { uk } from "../i18n/uk.ts";
import type { SortColumn, SortDirection } from "../types/tableSort.ts";
import { Badge } from "./Badge.tsx";
import styles from "./ItemTable.module.css";
import { SortableHeader } from "./SortableHeader.tsx";
import { QuantityCell } from "./QuantityCell.tsx";
import { PriorityButton } from "./PriorityButton.tsx";
import { ItemName } from "./ItemName.tsx";

interface ItemTableProps {
  /** Назва таблиці для читача екрана. */
  label: string;
  nameLabel: string;
  statusLabel: string;
  categoryLabel: string;
  cartLabel?: string;
  showStatus: boolean;
  showQuantity?: boolean;
  quantityLabel?: string;
  showCategory: boolean;
  showPriority: boolean;
  sortBy: SortColumn;
  sortDirection: SortDirection;
  rows: readonly {
    id: string;
    name: string;
    status: Status;
    priority: Priority;
    statusLabel: string;
    quantityLabel?: string;
    quantity: number | null;
    /** Назва кнопки статусу для читача екрана; потрібна, лише коли статус перемикається. */
    toggleLabel?: string;
    categoryLabel: string;
    categoryTone: TagTone;
    inCart?: boolean;
    cartToggleLabel?: string;
  }[];
  onSort: (column: SortColumn) => void;
  onOpenItem?: (id: string) => void;
  /** Без обробника плашка статусу — лише показ. */
  onToggleStatus?: (id: string) => void;
  onToggleCart?: (id: string, inCart: boolean) => void;
  onTogglePriority?: (id: string) => void;
  onSaveQuantity?: (id: string, value: string) => string | null;
}

/** Таблиця позицій у порядку `rows`: назва і, за потреби, статус і категорія (REQ-CHEM-07). */
export function ItemTable({
  label,
  nameLabel,
  statusLabel,
  categoryLabel,
  cartLabel,
  showStatus,
  showQuantity,
  quantityLabel,
  showCategory,
  showPriority,
  sortBy,
  sortDirection,
  rows,
  onSort,
  onOpenItem,
  onToggleStatus,
  onToggleCart,
  onTogglePriority,
  onSaveQuantity,
}: ItemTableProps): React.JSX.Element {
  return (
    <table className={styles.table} aria-label={label}>
      <thead>
        <tr>
          {onToggleCart && (
            <th scope="col" className={styles.cartHeader}>
              {cartLabel}
            </th>
          )}
          <SortableHeader
            label={nameLabel}
            alignStart
            direction={sortBy === Column.Name ? sortDirection : undefined}
            onSort={(): void => onSort(Column.Name)}
          />
          {showQuantity && <th scope="col">{quantityLabel}</th>}
          {showPriority && <th scope="col">{uk.priority.label}</th>}
          {showStatus && (
            <SortableHeader
              label={statusLabel}
              direction={sortBy === Column.Status ? sortDirection : undefined}
              onSort={(): void => onSort(Column.Status)}
            />
          )}
          {showCategory && (
            <SortableHeader
              label={categoryLabel}
              direction={sortBy === Column.Category ? sortDirection : undefined}
              onSort={(): void => onSort(Column.Category)}
            />
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map((row): React.JSX.Element => {
          const status = <Badge tone={row.status}>{row.statusLabel}</Badge>;
          return (
            <tr key={row.id}>
              {onToggleCart && (
                <td className={styles.toggleCell}>
                  <label className={styles.cartTarget}>
                    <input
                      type="checkbox"
                      checked={row.inCart ?? false}
                      aria-label={row.cartToggleLabel}
                      onChange={(event): void => onToggleCart(row.id, event.currentTarget.checked)}
                    />
                  </label>
                </td>
              )}
              <th scope="row">
                <ItemName
                  name={row.name}
                  onOpen={onOpenItem ? (): void => onOpenItem(row.id) : undefined}
                />
              </th>
              {showQuantity && (
                <td>
                  {onSaveQuantity ? (
                    <QuantityCell
                      id={row.id}
                      name={row.name}
                      label={quantityLabel ?? ""}
                      quantity={row.quantity}
                      quantityLabel={row.quantityLabel}
                      onSave={onSaveQuantity}
                    />
                  ) : (
                    row.quantityLabel
                  )}
                </td>
              )}
              {showPriority && (
                <td>
                  <PriorityButton
                    priority={row.priority}
                    name={row.name}
                    onToggle={onTogglePriority ? (): void => onTogglePriority(row.id) : undefined}
                  />
                </td>
              )}
              {showStatus &&
                (onToggleStatus ? (
                  <td className={styles.toggleCell}>
                    <button
                      type="button"
                      className={styles.toggle}
                      aria-label={row.toggleLabel}
                      onClick={(): void => onToggleStatus(row.id)}
                    >
                      {status}
                    </button>
                  </td>
                ) : (
                  <td>{status}</td>
                ))}
              {showCategory && (
                <td>
                  <Badge tone={row.categoryTone}>{row.categoryLabel}</Badge>
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
