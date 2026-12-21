import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import type { TripRoadSortColumn, TripSortColumn, TripSortConfig } from "../types/listSettings.ts";

/** Розділи з позиціями: одне сортування на всі; типове — за назвою за абеткою. */
export const TRIP_SECTION_SORT: TripSortConfig<TripSortColumn> = {
  storageName: "trip.listSettings",
  defaults: { sortBy: Column.Name, sortDirection: SortDirection.Ascending },
  columns: [Column.Name, Column.Category, Column.Status],
};

/** «В дорогу»: типове — за статусом («Взяти» зверху), у групі — за назвою. */
export const TRIP_ROAD_SORT: TripSortConfig<TripRoadSortColumn> = {
  storageName: "trip.roadSettings",
  defaults: { sortBy: Column.Status, sortDirection: SortDirection.Ascending },
  columns: [Column.Name, Column.Category, Column.Status, Column.Quantity, Column.Module],
};
