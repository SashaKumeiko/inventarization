import type { Column } from "../../../shared/consts/tableSort.ts";
import type { SortDirection } from "../../../shared/types/tableSort.ts";

/** Стовпці таблиці розділу з позиціями «Валізи», за якими можна сортувати. */
export type TripSortColumn = typeof Column.Name | typeof Column.Category | typeof Column.Status;

/** Стовпці «В дорогу», за якими можна сортувати: ще кількість і розділ (`module`). */
export type TripRoadSortColumn = TripSortColumn | typeof Column.Quantity | typeof Column.Module;

/** Сортування таблиці «Валізи»: зберігається на телефоні. */
export interface TripSortSettings<C extends string = TripSortColumn> {
  sortBy: C;
  sortDirection: SortDirection;
}

/** Збережене сортування однієї таблиці: ключ у `localStorage`, типове значення й стовпці. */
export interface TripSortConfig<C extends string> {
  storageName: string;
  defaults: TripSortSettings<C>;
  columns: readonly C[];
}
