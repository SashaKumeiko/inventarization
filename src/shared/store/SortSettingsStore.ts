import { persist } from "zustand/middleware";
import { createStore, type StoreApi } from "zustand/vanilla";
import { SortDirection } from "../consts/tableSort.ts";
import type { SortDirection as SortDirectionType } from "../types/tableSort.ts";

/** Стан сортування таблиці: вибраний стовпець і напрям. */
export interface SortSettings<C extends string> {
  sortBy: C;
  sortDirection: SortDirectionType;
}

/** Налаштування збереженого сортування таблиці. */
export interface SortSettingsConfig<C extends string> {
  storageName: string;
  defaults: SortSettings<C>;
  columns: readonly C[];
}

/**
 * Узагальнене сховище збереженого сортування таблиці (REFACTOR-03). Вибір належить телефону, а
 * не акаунту, тож вихід його не скидає. Невідоме збережене значення замінюється типовим.
 */
export class SortSettingsStore<C extends string> {
  readonly state: Pick<StoreApi<SortSettings<C>>, "getState" | "subscribe">;
  readonly #store: StoreApi<SortSettings<C>>;

  constructor({ storageName, defaults, columns }: SortSettingsConfig<C>) {
    const isColumn = (value: unknown): value is C =>
      columns.some((column): boolean => column === value);
    this.#store = createStore<SortSettings<C>>()(
      persist((): SortSettings<C> => defaults, {
        name: storageName,
        merge: (persisted, current): SortSettings<C> => {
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

  readonly update = (changes: Partial<SortSettings<C>>): void => {
    this.#store.setState(changes);
  };
}
