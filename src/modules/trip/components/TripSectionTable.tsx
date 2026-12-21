import { Check } from "lucide-react";
import { Column } from "../../../shared/consts/tableSort.ts";
import type { ListSearchView } from "../../../shared/types/listSearch.ts";
import type { SortDirection } from "../../../shared/types/tableSort.ts";
import { Badge } from "../../../shared/ui/Badge.tsx";
import { ItemName } from "../../../shared/ui/ItemName.tsx";
import { SortableHeader } from "../../../shared/ui/SortableHeader.tsx";
import type { TripSortColumn } from "../types/listSettings.ts";
import type { TripSectionRow, TripSectionView } from "../types/tripSectionView.ts";
import styles from "./TripSectionTable.module.css";

interface TripSectionTableProps {
  texts: TripSectionView["texts"];
  sortBy: TripSortColumn;
  sortDirection: SortDirection;
  rows: readonly TripSectionRow[];
  /** Архівний список: статуси неактивні. */
  readOnly: boolean;
  /** Збіги пошуку (REQ-UX-09): рядки підсвічено, поточний — сильніше. */
  search: Pick<ListSearchView, "matchIds" | "currentId"> | null;
  onSort: (column: TripSortColumn) => void;
  onToggle: (id: string) => void;
  /** Дотик до назви відкриває «Додати в списки» (жест обрав власник, 2026-12-21). */
  onOpenItem: (id: string) => void;
}

/**
 * Таблиця розділу «Валізи»: назва (з позначкою запасу «немає»), плашка категорії й статус у
 * вибраному списку; заголовки сортують (REQ-TRIP-10). Без стовпців запасів і покупок, тож не
 * `ItemTable`, а її стилі через `composes`, як у «Речах». Рядок має `data-row-id` для пошуку.
 */
export function TripSectionTable({
  texts,
  sortBy,
  sortDirection,
  rows,
  readOnly,
  search,
  onSort,
  onToggle,
  onOpenItem,
}: TripSectionTableProps): React.JSX.Element {
  const header = (column: TripSortColumn, label: string): React.JSX.Element => (
    <SortableHeader
      label={label}
      direction={sortBy === column ? sortDirection : undefined}
      onSort={(): void => onSort(column)}
    />
  );

  return (
    <table className={styles.table} aria-label={texts.title}>
      <thead>
        <tr>
          {header(Column.Name, texts.nameLabel)}
          {header(Column.Category, texts.categoryLabel)}
          {header(Column.Status, texts.takeLabel)}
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
              <span className={styles.name}>
                <ItemName
                  name={row.name}
                  onOpen={(): void => onOpenItem(row.id)}
                  opensDialog={texts.addToLists}
                />
                {row.outOfStock !== null && <Badge tone="urgent">{row.outOfStock}</Badge>}
              </span>
            </th>
            <td className={styles.badgeCell}>
              <Badge tone={row.categoryTone}>{row.categoryLabel}</Badge>
            </td>
            <td className={styles.statusCell}>
              <button
                type="button"
                className={styles.toggle}
                aria-pressed={row.taking}
                aria-label={row.toggleLabel}
                disabled={readOnly}
                onClick={(): void => onToggle(row.id)}
              >
                {row.taking && <Check className={styles.icon} aria-hidden="true" />}
                {row.statusLabel}
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
