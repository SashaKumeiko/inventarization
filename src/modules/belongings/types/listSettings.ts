import type { Column } from "../../../shared/consts/tableSort.ts";
import type { SortDirection } from "../../../shared/types/tableSort.ts";

/** Стовпці таблиці розділу, за якими можна сортувати. */
export type BelongingsSortColumn = typeof Column.Name | typeof Column.Category;

/** Сортування таблиць розділів «Речей»: одне на всі розділи, зберігається на телефоні. */
export interface BelongingsSortSettings {
  sortBy: BelongingsSortColumn;
  sortDirection: SortDirection;
}
