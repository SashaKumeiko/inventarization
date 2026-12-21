import { persist } from "zustand/middleware";
import { createStore, type StoreApi } from "zustand/vanilla";
import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import { DEFAULT_BELONGINGS_SORT } from "../consts/listSettings.ts";
import type { BelongingsSortSettings } from "../types/listSettings.ts";

/**
 * Сортування таблиць розділів «Речей» (REQ-BEL-04, як REQ-CHEM-07): одне на всі розділи. Вибір
 * належить телефону, а не акаунту, тож вихід його не скидає. Невідоме збережене значення
 * замінюється типовим.
 */
export class BelongingsListSettingsStore {
  readonly state: Pick<StoreApi<BelongingsSortSettings>, "getState" | "subscribe">;
  readonly #store: StoreApi<BelongingsSortSettings>;

  constructor() {
    this.#store = createStore<BelongingsSortSettings>()(
      persist((): BelongingsSortSettings => DEFAULT_BELONGINGS_SORT, {
        name: "belongings.listSettings",
        merge: (persisted, current): BelongingsSortSettings => {
          if (typeof persisted !== "object" || persisted === null) {
            return current;
          }
          const { sortBy, sortDirection } = persisted as Partial<Record<string, unknown>>;
          return {
            sortBy: sortBy === Column.Name || sortBy === Column.Category ? sortBy : current.sortBy,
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

  readonly update = (changes: Partial<BelongingsSortSettings>): void => {
    this.#store.setState(changes);
  };
}
