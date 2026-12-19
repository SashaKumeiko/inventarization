import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import { persist } from "zustand/middleware";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { ShoppingListSettings } from "../types/listSettings.ts";

/**
 * Вигляд списку покупок. Вибір належить телефону, а не акаунту, тож вихід його не скидає; ключ
 * свій, окремо від списку хімії.
 */
export class ShoppingListSettingsStore {
  readonly #store = createStore<ShoppingListSettings>()(
    persist(
      (): ShoppingListSettings => ({
        showModule: true,
        showPriority: false,
        onlyNecessary: false,
        showStatus: true,
        showCategory: true,
        showQuantity: false,
        sortBy: Column.Status,
        sortDirection: SortDirection.Ascending,
      }),
      { name: "shopping.listSettings" },
    ),
  );
  readonly state: Pick<StoreApi<ShoppingListSettings>, "getState" | "subscribe"> = this.#store;

  readonly update = (changes: Partial<ShoppingListSettings>): void => {
    this.#store.setState(changes);
  };
}
