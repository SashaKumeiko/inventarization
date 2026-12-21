import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import type { TripSortSettings } from "../types/listSettings.ts";

/** Типове сортування: за назвою за абеткою. */
export const DEFAULT_TRIP_SORT: TripSortSettings = {
  sortBy: Column.Name,
  sortDirection: SortDirection.Ascending,
};
