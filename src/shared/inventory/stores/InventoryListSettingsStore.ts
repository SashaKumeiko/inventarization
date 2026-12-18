import { persist } from "zustand/middleware";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { InventoryListSettings as ListSettings } from "../types/list.ts";

/**
 * Вигляд таблиці. Вибір належить телефону, а не акаунту, тож вихід його не скидає. `persist`
 * зливає запис із типовими значеннями, тож старий запис без напрямку лишається чинним.
 */
export class InventoryListSettingsStore {
  readonly state: Pick<StoreApi<ListSettings>, "getState" | "subscribe">;
  readonly #store: StoreApi<ListSettings>;

  constructor(name: string) {
    this.#store = createStore<ListSettings>()(
      persist(
        (): ListSettings => ({
          showCategory: true,
          showQuantity: false,
          sortBy: "status",
          sortDirection: "ascending",
        }),
        { name },
      ),
    );
    this.state = this.#store;
  }

  readonly update = (changes: Partial<ListSettings>): void => {
    this.#store.setState(changes);
  };
}
