import { SortDirection } from "../../../shared/consts/tableSort.ts";
import type { TripSortSettings } from "../types/listSettings.ts";

/**
 * Дотик до заголовка таблиці «Валізи»: новий стовпець — за зростанням, той самий — змінює напрям.
 * Спільне для розділів з позиціями й «В дорогу».
 */
export function nextSort<C extends string>(
  { sortBy, sortDirection }: TripSortSettings<C>,
  column: C,
): TripSortSettings<C> {
  return {
    sortBy: column,
    sortDirection:
      column === sortBy && sortDirection === SortDirection.Ascending
        ? SortDirection.Descending
        : SortDirection.Ascending,
  };
}
