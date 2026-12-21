import type { Column } from "../../../shared/consts/tableSort.ts";
import type { SortDirection } from "../../../shared/types/tableSort.ts";

/** Стовпці таблиці розділу «Валізи», за якими можна сортувати. */
export type TripSortColumn = typeof Column.Name | typeof Column.Category | typeof Column.Status;

/** Сортування таблиць розділів «Валізи»: одне на всі розділи, зберігається на телефоні. */
export interface TripSortSettings {
  sortBy: TripSortColumn;
  sortDirection: SortDirection;
}
