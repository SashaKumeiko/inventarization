import { persist } from "zustand/middleware";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { InventoryColumnSettings } from "../types/list.ts";

/**
 * Спільні налаштування видимих колонок для всіх інвентарних розділів (крім списку покупок).
 * Вибір належить телефону, а не акаунту, тож вихід його не скидає.
 */
export class InventoryColumnsStore {
  readonly state: Pick<StoreApi<InventoryColumnSettings>, "getState" | "subscribe">;
  readonly #store: StoreApi<InventoryColumnSettings>;

  constructor(name = "inventory.columnSettings") {
    this.#store = createStore<InventoryColumnSettings>()(
      persist(
        (): InventoryColumnSettings => ({
          showPriority: false,
          showCategory: true,
          showQuantity: false,
        }),
        { name },
      ),
    );
    this.state = this.#store;
  }

  readonly update = (changes: Partial<InventoryColumnSettings>): void => {
    this.#store.setState(changes);
  };
}
