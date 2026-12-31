import { persist } from "zustand/middleware";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { StocksColumnSettings } from "../types/sectionView.ts";

/**
 * Видимі стовпці — спільні для всіх розділів запасів (крім «Покупок»). Вибір належить телефону, а
 * не акаунту, тож вихід його не скидає. Ключ старший за модуль: під ним вибір уже збережено на
 * телефонах.
 */
export class StocksColumnsStore {
  readonly state: Pick<StoreApi<StocksColumnSettings>, "getState" | "subscribe">;
  readonly #store: StoreApi<StocksColumnSettings>;

  constructor() {
    this.#store = createStore<StocksColumnSettings>()(
      persist(
        (): StocksColumnSettings => ({
          showPriority: false,
          showCategory: true,
          showQuantity: false,
        }),
        { name: "inventory.columnSettings" },
      ),
    );
    this.state = this.#store;
  }

  readonly update = (changes: Partial<StocksColumnSettings>): void => {
    this.#store.setState(changes);
  };
}
