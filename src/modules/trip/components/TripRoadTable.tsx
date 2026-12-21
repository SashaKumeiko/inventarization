import { CircleMinus, Luggage } from "lucide-react";
import { Column } from "../../../shared/consts/tableSort.ts";
import type { ListSearchView } from "../../../shared/types/listSearch.ts";
import type { SortDirection } from "../../../shared/types/tableSort.ts";
import { Badge } from "../../../shared/ui/Badge.tsx";
import { QuantityCell } from "../../../shared/ui/QuantityCell.tsx";
import { SortableHeader } from "../../../shared/ui/SortableHeader.tsx";
import { TableFrame } from "../../../shared/ui/TableFrame.tsx";
import type { TripRoadSortColumn } from "../types/listSettings.ts";
import type { TripRoadRow, TripRoadView } from "../types/tripRoadView.ts";
import { TripSectionIcon } from "./TripSectionIcon.tsx";
import styles from "./TripRoadTable.module.css";

interface TripRoadTableProps {
  texts: TripRoadView["texts"];
  rows: readonly TripRoadRow[];
  sortBy: TripRoadSortColumn;
  sortDirection: SortDirection;
  /** Архівний список: чекбокси, кількість і «Прибрати» неактивні. */
  readOnly: boolean;
  /** Збіги пошуку (REQ-UX-09): рядки підсвічено, поточний — сильніше. */
  search: Pick<ListSearchView, "matchIds" | "currentId"> | null;
  onTogglePacked: (itemId: string, packed: boolean) => void;
  /** Кількість у списку рядка `listId`: чернетка не потрапить в інший список. */
  onSaveQuantity: (listId: string, itemId: string, value: string) => string | null;
  onRemove: (itemId: string) => void;
  onSort: (column: TripRoadSortColumn) => void;
}

/**
 * Таблиця «В дорогу»: чекбокс «у валізі» (як «у кошику» списку покупок), назва, плашка категорії,
 * кількість «скільки взяти», іконка розділу й «Прибрати зі списку». Рамка з підказкою прокрутки —
 * `TableFrame`, стилі таблиці позицій — через `composes`. Ключ рядка — id запису (список і
 * позиція), тож чернетка кількості не переходить на рядок іншого списку; `data-row-id` — для пошуку.
 */
export function TripRoadTable({
  texts,
  rows,
  sortBy,
  sortDirection,
  readOnly,
  search,
  onTogglePacked,
  onSaveQuantity,
  onRemove,
  onSort,
}: TripRoadTableProps): React.JSX.Element {
  const header = (
    column: TripRoadSortColumn,
    label: string,
  ): { label: string; direction: SortDirection | undefined; onSort: () => void } => ({
    label,
    direction: sortBy === column ? sortDirection : undefined,
    onSort: (): void => onSort(column),
  });

  return (
    <TableFrame>
      <table className={styles.table} data-cart="true" aria-label={texts.title}>
        <thead>
          <tr>
            <SortableHeader
              className={styles.cartHeader}
              data-cart-header="true"
              icon={Luggage}
              {...header(Column.Status, texts.packedLabel)}
            />
            <SortableHeader sticky {...header(Column.Name, texts.nameLabel)} />
            <SortableHeader {...header(Column.Category, texts.categoryLabel)} />
            <SortableHeader {...header(Column.Quantity, texts.quantityColumn)} />
            <SortableHeader {...header(Column.Module, texts.sectionLabel)} />
            <th scope="col">
              <span className={styles.srOnly}>{texts.removeLabel}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row): React.JSX.Element => (
            <tr
              key={row.id}
              data-row-id={row.id}
              data-packed={row.packed}
              data-match={
                row.id === search?.currentId
                  ? "current"
                  : search?.matchIds.includes(row.id) === true
                    ? "other"
                    : undefined
              }
              aria-current={row.id === search?.currentId ? "true" : undefined}
            >
              <td className={styles.cartCell}>
                <label className={styles.cartTarget}>
                  <input
                    type="checkbox"
                    checked={row.packed}
                    aria-label={row.packedLabel}
                    disabled={readOnly}
                    onChange={(event): void =>
                      onTogglePacked(row.itemId, event.currentTarget.checked)
                    }
                  />
                </label>
              </td>
              <th scope="row">{row.name}</th>
              <td className={styles.badgeCell}>
                <Badge tone={row.categoryTone}>{row.categoryLabel}</Badge>
              </td>
              <td>
                {readOnly ? (
                  row.quantityText
                ) : (
                  <QuantityCell
                    id={row.id}
                    name={row.name}
                    label={texts.quantityLabel}
                    quantity={row.quantity}
                    quantityLabel={row.quantityText}
                    inputMode="numeric"
                    onSave={(_id, value): string | null =>
                      onSaveQuantity(row.listId, row.itemId, value)
                    }
                  />
                )}
              </td>
              <td>
                {row.section !== null && (
                  <TripSectionIcon section={row.section} label={row.sectionLabel} />
                )}
              </td>
              <td className={styles.actionCell}>
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={row.removeLabel}
                  aria-haspopup="dialog"
                  disabled={readOnly}
                  onClick={(): void => onRemove(row.itemId)}
                >
                  <CircleMinus aria-hidden="true" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableFrame>
  );
}
