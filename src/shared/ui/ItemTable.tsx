import { ChevronLeft, ChevronRight } from "lucide-react";
import { Column } from "../consts/tableSort.ts";
import type { TagTone } from "../types/badgeTone.ts";
import type { Status } from "../types/status.ts";
import type { Priority } from "../types/priority.ts";
import type { ModuleId } from "../types/module.ts";
import { uk } from "../i18n/uk.ts";
import type { SortColumn, SortDirection } from "../types/tableSort.ts";
import type { ListSearchView } from "../types/listSearch.ts";
import { Badge } from "./Badge.tsx";
import { StatusBadge } from "./StatusBadge.tsx";
import styles from "./ItemTable.module.css";
import { SortableHeader } from "./SortableHeader.tsx";
import { QuantityCell } from "./QuantityCell.tsx";
import { PriorityButton } from "./PriorityButton.tsx";
import { ItemName } from "./ItemName.tsx";
import { ModuleIcon } from "./ModuleIcon.tsx";
import { useEffect, useRef, useState } from "react";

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
  showModule?: boolean;
  moduleLabel?: string;
  sortBy: SortColumn;
  sortDirection: SortDirection;
  rows: readonly {
    id: string;
    name: string;
    status: Status;
    priority: Priority;
    module?: ModuleId;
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
  /** Збіги пошуку (REQ-UX-09): рядки підсвічено, поточний — сильніше. */
  search?: Pick<ListSearchView, "matchIds" | "currentId"> | null;
  onSort: (column: SortColumn) => void;
  onOpenItem?: (id: string) => void;
  /** Без обробника плашка статусу — лише показ. */
  onToggleStatus?: (id: string) => void;
  onToggleCart?: (id: string, inCart: boolean) => void;
  onTogglePriority?: (id: string) => void;
  onSaveQuantity?: (id: string, value: string) => string | null;
}

/**
 * Таблиця позицій у порядку `rows`: назва і, за потреби, статус і категорія (REQ-CHEM-07).
 * Рядок має `data-row-id`: за ним пошук у шапці прокручує список до збігу (useScrollToRow).
 */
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
  showModule,
  moduleLabel,
  sortBy,
  sortDirection,
  rows,
  search = null,
  onSort,
  onOpenItem,
  onToggleStatus,
  onToggleCart,
  onTogglePriority,
  onSaveQuantity,
}: ItemTableProps): React.JSX.Element {
  const frameRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [hasMoreLeft, setHasMoreLeft] = useState(false);
  const [hasMoreRight, setHasMoreRight] = useState(false);

  useEffect((): (() => void) => {
    const scroll = scrollRef.current;
    const table = tableRef.current;
    const frame = frameRef.current;
    const cartHeader = table?.querySelector<HTMLElement>("th[data-cart-header='true']");
    const nameHeader = table?.querySelector<HTMLElement>("thead th[data-sticky='true']");
    const measure = (): void => {
      if (scroll) {
        setHasMoreLeft(scroll.scrollLeft > 1);
        setHasMoreRight(scroll.scrollLeft + scroll.clientWidth < scroll.scrollWidth - 1);
      }
      // Прокручується лише частина праворуч від закріплених стовпців (кошик і назва);
      // стрілки сідають на лінію під рядком заголовків.
      if (frame && nameHeader) {
        const header = nameHeader.getBoundingClientRect();
        const { left, top } = frame.getBoundingClientRect();
        frame.style.setProperty("--scroll-start", `${Math.max(header.right - left, 0)}px`);
        frame.style.setProperty("--header-bottom", `${header.bottom - top}px`);
      }
      if (table && cartHeader) {
        const width = cartHeader.getBoundingClientRect().width;
        if (width > 0) table.style.setProperty("--cart-offset", `${width}px`);
      }
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (scroll) observer?.observe(scroll);
    if (table) observer?.observe(table);
    if (cartHeader) observer?.observe(cartHeader);
    if (nameHeader) observer?.observe(nameHeader);
    window.addEventListener("resize", measure);
    scroll?.addEventListener("scroll", measure, { passive: true });
    return (): void => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      scroll?.removeEventListener("scroll", measure);
    };
  }, []);

  return (
    <div
      ref={frameRef}
      className={styles.frame}
      data-more-left={hasMoreLeft}
      data-more-right={hasMoreRight}
    >
      <div className={styles.scroll} ref={scrollRef}>
        <table
          className={styles.table}
          ref={tableRef}
          aria-label={label}
          data-cart={!!onToggleCart}
        >
          <thead>
            <tr>
              {onToggleCart && (
                <th scope="col" className={styles.cartHeader} data-cart-header="true">
                  {cartLabel}
                </th>
              )}
              <SortableHeader
                label={nameLabel}
                sticky
                direction={sortBy === Column.Name ? sortDirection : undefined}
                onSort={(): void => onSort(Column.Name)}
              />
              {showQuantity && <th scope="col">{quantityLabel}</th>}
              {showPriority && (
                <SortableHeader
                  label={uk.priority.label}
                  direction={sortBy === Column.Priority ? sortDirection : undefined}
                  onSort={(): void => onSort(Column.Priority)}
                />
              )}
              {showModule && (
                <SortableHeader
                  label={moduleLabel ?? ""}
                  direction={sortBy === Column.Module ? sortDirection : undefined}
                  onSort={(): void => onSort(Column.Module)}
                />
              )}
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
              const status = (
                <StatusBadge
                  status={row.status}
                  label={row.statusLabel}
                  toggleLabel={row.toggleLabel}
                  onToggle={onToggleStatus ? (): void => onToggleStatus(row.id) : undefined}
                />
              );
              return (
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
                  {onToggleCart && (
                    <td className={styles.cartCell}>
                      <label className={styles.cartTarget}>
                        <input
                          type="checkbox"
                          checked={row.inCart ?? false}
                          aria-label={row.cartToggleLabel}
                          onChange={(event): void =>
                            onToggleCart(row.id, event.currentTarget.checked)
                          }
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
                        onToggle={
                          onTogglePriority ? (): void => onTogglePriority(row.id) : undefined
                        }
                      />
                    </td>
                  )}
                  {showModule && <td>{row.module && <ModuleIcon module={row.module} />}</td>}
                  {showStatus && <td className={styles.badgeCell}>{status}</td>}
                  {showCategory && (
                    <td className={styles.badgeCell}>
                      <Badge tone={row.categoryTone}>{row.categoryLabel}</Badge>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {hasMoreLeft && <ChevronLeft className={styles.moreLeft} aria-hidden="true" />}
      {hasMoreRight && <ChevronRight className={styles.moreRight} aria-hidden="true" />}
    </div>
  );
}
