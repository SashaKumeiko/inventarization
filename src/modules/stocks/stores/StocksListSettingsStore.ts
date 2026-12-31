import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import { SortSettingsStore } from "../../../shared/store/SortSettingsStore.ts";
import type { SortColumn } from "../../../shared/types/tableSort.ts";

/**
 * Сортування таблиць запасів: у кожного розділу своє, зокрема в майбутнього власного. Ключ у
 * `localStorage` — `<id розділу>.listSettings`: так вибір уже збережено на телефонах (REQ-CAT-07).
 */
export class StocksListSettingsStore {
  readonly #sections: Map<string, SortSettingsStore<SortColumn>> = new Map();

  /** Той самий екземпляр для кожного відкриття розділу; телефон запам'ятовує лише вибір користувача. */
  readonly forSection = (sectionId: string): SortSettingsStore<SortColumn> => {
    const existing = this.#sections.get(sectionId);
    if (existing) {
      return existing;
    }
    const created = new SortSettingsStore<SortColumn>({
      storageName: `${sectionId}.listSettings`,
      defaults: { sortBy: Column.Status, sortDirection: SortDirection.Ascending },
      columns: [Column.Status, Column.Name, Column.Category, Column.Priority],
    });
    this.#sections.set(sectionId, created);
    return created;
  };
}
