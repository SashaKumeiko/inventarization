import type { Status } from "../types/status.ts";
import { Badge } from "./Badge.tsx";
import styles from "./ItemTable.module.css";

interface ItemTableProps {
  /** Назва таблиці для читача екрана. */
  label: string;
  nameLabel: string;
  statusLabel: string;
  categoryLabel: string;
  showCategory: boolean;
  rows: readonly {
    id: string;
    name: string;
    status: Status;
    statusLabel: string;
    categoryLabel: string;
  }[];
}

/** Таблиця позицій у порядку `rows`: назва, статус і, за потреби, категорія (REQ-CHEM-07). */
export function ItemTable({
  label,
  nameLabel,
  statusLabel,
  categoryLabel,
  showCategory,
  rows,
}: ItemTableProps): React.JSX.Element {
  return (
    <table className={styles.table} aria-label={label}>
      <thead>
        <tr>
          <th scope="col">{nameLabel}</th>
          <th scope="col">{statusLabel}</th>
          {showCategory && <th scope="col">{categoryLabel}</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row): React.JSX.Element => (
          <tr key={row.id}>
            <th scope="row">{row.name}</th>
            <td>
              <Badge tone={row.status}>{row.statusLabel}</Badge>
            </td>
            {showCategory && (
              <td>
                <Badge tone="neutral">{row.categoryLabel}</Badge>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
