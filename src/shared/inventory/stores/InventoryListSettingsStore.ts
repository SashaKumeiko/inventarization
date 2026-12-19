import { Column, SortDirection } from "../../consts/tableSort.ts";
import { persist } from "zustand/middleware";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { InventorySortSettings } from "../types/list.ts";

/**
 * Сортування таблиці конкретного інвентарного розділу. Вибір належить телефону, а не акаунту,
 * тож вихід його не скидає. `persist` зливає запис із типовими значеннями, тож старий запис без
 * напрямку лишається чинним.
 */
export class InventoryListSettingsStore {
  readonly state: Pick<StoreApi<InventorySortSettings>, "getState" | "subscribe">;
  readonly #store: StoreApi<InventorySortSettings>;

  constructor(name: string) {
    this.#store = createStore<InventorySortSettings>()(
      persist(
        (): InventorySortSettings => ({
          sortBy: Column.Status,
          sortDirection: SortDirection.Ascending,
        }),
        {
          name,
          merge: (persisted, current): InventorySortSettings => {
            if (typeof persisted !== "object" || persisted === null) {
              return current;
            }
            const data = persisted as Partial<InventorySortSettings>;
            return {
              sortBy: data.sortBy ?? current.sortBy,
              sortDirection: data.sortDirection ?? current.sortDirection,
            };
          },
        },
      ),
    );
    this.state = this.#store;
  }

  readonly update = (changes: Partial<InventorySortSettings>): void => {
    this.#store.setState(changes);
  };
}
