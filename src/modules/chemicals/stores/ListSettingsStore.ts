import { persist } from "zustand/middleware";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { ListSettings } from "../types/listSettings.ts";

/**
 * Вигляд таблиці. Вибір належить телефону, а не акаунту, тож вихід його не скидає. `persist`
 * зливає запис із типовими значеннями, тож старий запис без напрямку лишається чинним.
 */
export class ListSettingsStore {
  readonly #store = createStore<ListSettings>()(
    persist(
      (): ListSettings => ({
        showCategory: true,
        sortBy: "status",
        sortDirection: "ascending",
      }),
      { name: "chemicals.listSettings" },
    ),
  );
  readonly state: Pick<StoreApi<ListSettings>, "getState" | "subscribe"> = this.#store;

  readonly update = (changes: Partial<ListSettings>): void => {
    this.#store.setState(changes);
  };
}
