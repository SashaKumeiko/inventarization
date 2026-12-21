import { persist } from "zustand/middleware";
import { createStore, type StoreApi } from "zustand/vanilla";
import { SortDirection } from "../../../shared/consts/tableSort.ts";
import { TRIP_ROAD_SORT, TRIP_SECTION_SORT } from "../consts/listSettings.ts";
import type {
  TripRoadSortColumn,
  TripSortColumn,
  TripSortConfig,
  TripSortSettings,
} from "../types/listSettings.ts";

/**
 * Збережене сортування таблиці «Валізи» (REQ-TRIP-10, як REQ-CHEM-07). Вибір належить телефону, а
 * не акаунту, тож вихід його не скидає. Невідоме збережене значення замінюється типовим.
 */
class TripSortStore<C extends string> {
  readonly state: Pick<StoreApi<TripSortSettings<C>>, "getState" | "subscribe">;
  readonly #store: StoreApi<TripSortSettings<C>>;

  constructor({ storageName, defaults, columns }: TripSortConfig<C>) {
    const isColumn = (value: unknown): value is C =>
      columns.some((column): boolean => column === value);
    this.#store = createStore<TripSortSettings<C>>()(
      persist((): TripSortSettings<C> => defaults, {
        name: storageName,
        merge: (persisted, current): TripSortSettings<C> => {
          if (typeof persisted !== "object" || persisted === null) {
            return current;
          }
          const { sortBy, sortDirection } = persisted as Partial<Record<string, unknown>>;
          return {
            sortBy: isColumn(sortBy) ? sortBy : current.sortBy,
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

  readonly update = (changes: Partial<TripSortSettings<C>>): void => {
    this.#store.setState(changes);
  };
}

/** Сортування розділів з позиціями: одне на всі розділи. */
export class TripListSettingsStore extends TripSortStore<TripSortColumn> {
  constructor() {
    super(TRIP_SECTION_SORT);
  }
}

/** Сортування «В дорогу»: свої стовпці й типовий порядок, тож окремо від розділів. */
export class TripRoadSettingsStore extends TripSortStore<TripRoadSortColumn> {
  constructor() {
    super(TRIP_ROAD_SORT);
  }
}
