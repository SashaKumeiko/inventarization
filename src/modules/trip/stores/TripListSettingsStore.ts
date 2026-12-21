import { SortSettingsStore } from "../../../shared/store/SortSettingsStore.ts";
import { TRIP_ROAD_SORT, TRIP_SECTION_SORT } from "../consts/listSettings.ts";
import type { TripRoadSortColumn, TripSortColumn } from "../types/listSettings.ts";

/** Сортування розділів з позиціями: одне на всі розділи. */
export class TripListSettingsStore extends SortSettingsStore<TripSortColumn> {
  constructor() {
    super(TRIP_SECTION_SORT);
  }
}

/** Сортування «В дорогу»: свої стовпці й типовий порядок, тож окремо від розділів. */
export class TripRoadSettingsStore extends SortSettingsStore<TripRoadSortColumn> {
  constructor() {
    super(TRIP_ROAD_SORT);
  }
}
