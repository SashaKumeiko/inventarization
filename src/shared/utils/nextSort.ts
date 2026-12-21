import { SortDirection } from "../consts/tableSort.ts";
import type { SortDirection as SortDirectionType } from "../types/tableSort.ts";

/**
 * Наступне сортування після дотику до заголовка таблиці: новий стовпець — за зростанням,
 * той самий — змінює напрям (REFACTOR-03).
 */
export function nextSort<C extends string>(
  { sortBy, sortDirection }: { sortBy: C; sortDirection: SortDirectionType },
  column: C,
): { sortBy: C; sortDirection: SortDirectionType } {
  return {
    sortBy: column,
    sortDirection:
      column === sortBy && sortDirection === SortDirection.Ascending
        ? SortDirection.Descending
        : SortDirection.Ascending,
  };
}
