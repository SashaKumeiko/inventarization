import type { TagTone } from "../types/badgeTone.ts";
import type { Status } from "../types/status.ts";
import type { SortColumn, SortDirection } from "../types/tableSort.ts";
import { Badge } from "./Badge.tsx";
import styles from "./ItemTable.module.css";
import { SortableHeader } from "./SortableHeader.tsx";

interface ItemTableProps {
  /** Назва таблиці для читача екрана. */
  label: string;
  nameLabel: string;
  statusLabel: string;
  categoryLabel: string;
  showStatus: boolean;
  showCategory: boolean;
  sortBy: SortColumn;
  sortDirection: SortDirection;
  rows: readonly {
    id: string;
    name: string;
    status: Status;
    statusLabel: string;
    /** Назва кнопки статусу для читача екрана; потрібна, лише коли статус перемикається. */
    toggleLabel?: string;
    categoryLabel: string;
    categoryTone: TagTone;
  }[];
  onSort: (column: SortColumn) => void;
  /** Без обробника плашка статусу — лише показ. */
  onToggleStatus?: (id: string) => void;
}

/** Таблиця позицій у порядку `rows`: назва і, за потреби, статус і категорія (REQ-CHEM-07). */
export function ItemTable({
  label,
  nameLabel,
  statusLabel,
  categoryLabel,
  showStatus,
  showCategory,
  sortBy,
  sortDirection,
  rows,
  onSort,
  onToggleStatus,
}: ItemTableProps): React.JSX.Element {
  return (
    <table className={styles.table} aria-label={label}>
      <thead>
        <tr>
          <SortableHeader
            label={nameLabel}
            direction={sortBy === "name" ? sortDirection : undefined}
            onSort={(): void => onSort("name")}
          />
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
              <th scope="row">{row.name}</th>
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
