import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import type { BelongingsSortSettings } from "../types/listSettings.ts";

/** Типове сортування: за назвою за абеткою. */
export const DEFAULT_BELONGINGS_SORT: BelongingsSortSettings = {
  sortBy: Column.Name,
  sortDirection: SortDirection.Ascending,
};
