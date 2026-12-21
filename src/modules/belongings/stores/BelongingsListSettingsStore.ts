import { Column } from "../../../shared/consts/tableSort.ts";
import { SortSettingsStore } from "../../../shared/store/SortSettingsStore.ts";
import { DEFAULT_BELONGINGS_SORT } from "../consts/listSettings.ts";
import type { BelongingsSortColumn } from "../types/listSettings.ts";

/**
 * Сортування таблиць розділів «Речей» (REQ-BEL-04, як REQ-CHEM-07): одне на всі розділи. Вибір
 * належить телефону, а не акаунту, тож вихід його не скидає. Невідоме збережене значення
 * замінюється типовим.
 */
export class BelongingsListSettingsStore extends SortSettingsStore<BelongingsSortColumn> {
  constructor() {
    super({
      storageName: "belongings.listSettings",
      defaults: DEFAULT_BELONGINGS_SORT,
      columns: [Column.Name, Column.Category],
    });
  }
}
