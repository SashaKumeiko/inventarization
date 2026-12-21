import { persist } from "zustand/middleware";
import { createStore, type StoreApi } from "zustand/vanilla";
import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import { DEFAULT_TRIP_SORT } from "../consts/listSettings.ts";
import type { TripSortColumn, TripSortSettings } from "../types/listSettings.ts";

const COLUMNS: readonly unknown[] = [
  Column.Name,
  Column.Category,
  Column.Status,
] satisfies TripSortColumn[];

/**
 * Сортування таблиць розділів «Валізи» (REQ-TRIP-10, як REQ-CHEM-07): одне на всі розділи. Вибір
 * належить телефону, а не акаунту, тож вихід його не скидає. Невідоме збережене значення
 * замінюється типовим.
 */
export class TripListSettingsStore {
  readonly state: Pick<StoreApi<TripSortSettings>, "getState" | "subscribe">;
  readonly #store: StoreApi<TripSortSettings>;

  constructor() {
    this.#store = createStore<TripSortSettings>()(
      persist((): TripSortSettings => DEFAULT_TRIP_SORT, {
        name: "trip.listSettings",
        merge: (persisted, current): TripSortSettings => {
          if (typeof persisted !== "object" || persisted === null) {
            return current;
          }
          const { sortBy, sortDirection } = persisted as Partial<Record<string, unknown>>;
          return {
            sortBy: isSortColumn(sortBy) ? sortBy : current.sortBy,
            sortDirection:
              sortDirection === SortDirection.Ascending ||
              sortDirection === SortDirection.Descending
                ? sortDirection
                : current.sortDirection,
          };
        },
      }),
    );
    this.state = this.#store;
  }

  readonly update = (changes: Partial<TripSortSettings>): void => {
    this.#store.setState(changes);
  };
}

function isSortColumn(value: unknown): value is TripSortColumn {
  return COLUMNS.includes(value);
}
