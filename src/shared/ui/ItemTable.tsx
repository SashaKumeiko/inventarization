import type { TagTone } from "../types/badgeTone.ts";
import type { Status } from "../types/status.ts";
import type { SortColumn, SortDirection } from "../types/tableSort.ts";
import { Badge } from "./Badge.tsx";
import styles from "./ItemTable.module.css";
import { SortableHeader } from "./SortableHeader.tsx";
import { QuantityCell } from "./QuantityCell.tsx";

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
  sortBy: SortColumn;
  sortDirection: SortDirection;
  rows: readonly {
    id: string;
    name: string;
    status: Status;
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
  sortBy,
  sortDirection,
  rows,
  onSort,
  onOpenItem,
  onToggleStatus,
  onToggleCart,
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
            direction={sortBy === "name" ? sortDirection : undefined}
            onSort={(): void => onSort("name")}
          />
          {showQuantity && <th scope="col">{quantityLabel}</th>}
          {showStatus && (
            <SortableHeader
              label={statusLabel}
              direction={sortBy === "status" ? sortDirection : undefined}
              onSort={(): void => onSort("status")}
            />
          )}
          {showCategory && (
            <SortableHeader
              label={categoryLabel}
              direction={sortBy === "category" ? sortDirection : undefined}
              onSort={(): void => onSort("category")}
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
                {onOpenItem ? (
                  <button
                    type="button"
                    className={styles.itemName}
                    onClick={(): void => onOpenItem(row.id)}
                  >
                    {row.name}
                  </button>
                ) : (
                  row.name
                )}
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
