import { Column } from "../../../shared/consts/tableSort.ts";
import type { ListSearchView } from "../../../shared/types/listSearch.ts";
import type { SortDirection } from "../../../shared/types/tableSort.ts";
import { Badge } from "../../../shared/ui/Badge.tsx";
import { ItemName } from "../../../shared/ui/ItemName.tsx";
import { SortableHeader } from "../../../shared/ui/SortableHeader.tsx";
import type { BelongingsSortColumn } from "../types/listSettings.ts";
import type { BelongingRow } from "../types/sectionView.ts";
import styles from "./BelongingsTable.module.css";

interface BelongingsTableProps {
  /** Назва таблиці для читача екрана. */
  label: string;
  nameLabel: string;
  categoryLabel: string;
  sortBy: BelongingsSortColumn;
  sortDirection: SortDirection;
  rows: readonly BelongingRow[];
  /** Збіги пошуку (REQ-UX-09): рядки підсвічено, поточний — сильніше. */
  search: Pick<ListSearchView, "matchIds" | "currentId"> | null;
  onSort: (column: BelongingsSortColumn) => void;
  /** Дотик до назви відкриває картку речі. */
  onOpenItem: (id: string) => void;
}

/**
 * Таблиця речей розділу в порядку `rows`: назва і плашка категорії, заголовки сортують
 * (REQ-BEL-04). Без стовпців запасів, тож не `ItemTable`, а її стилі через `composes`. Рядок має
 * `data-row-id`: за ним пошук у шапці прокручує список до збігу.
 */
export function BelongingsTable({
  label,
  nameLabel,
  categoryLabel,
  sortBy,
  sortDirection,
  rows,
  search,
  onSort,
  onOpenItem,
}: BelongingsTableProps): React.JSX.Element {
  return (
    <table className={styles.table} aria-label={label}>
      <thead>
        <tr>
          <SortableHeader
            label={nameLabel}
            direction={sortBy === Column.Name ? sortDirection : undefined}
            onSort={(): void => onSort(Column.Name)}
          />
          <SortableHeader
            label={categoryLabel}
            direction={sortBy === Column.Category ? sortDirection : undefined}
            onSort={(): void => onSort(Column.Category)}
          />
        </tr>
      </thead>
      <tbody>
        {rows.map((row): React.JSX.Element => (
          <tr
            key={row.id}
            data-row-id={row.id}
            data-match={
              row.id === search?.currentId
                ? "current"
                : search?.matchIds.includes(row.id) === true
                  ? "other"
                  : undefined
            }
            aria-current={row.id === search?.currentId ? "true" : undefined}
          >
            <th scope="row">
              <ItemName name={row.name} onOpen={(): void => onOpenItem(row.id)} />
            </th>
            <td className={styles.badgeCell}>
              <Badge tone={row.categoryTone}>{row.categoryLabel}</Badge>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
