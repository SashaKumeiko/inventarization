import { uk } from "../../../shared/i18n/uk.ts";
import {
  InventoryListViewModel,
  type InventoryColumnsStore,
  type InventoryConnectivity,
} from "../../../shared/inventory/index.ts";
import type { InventoryListView } from "../../../shared/inventory/index.ts";
import { CHEMICAL_CATEGORIES } from "../consts/categories.ts";
import { CATEGORY_TONES } from "../consts/categoryTones.ts";
import type { ChemicalItem } from "../entities/chemicalItem.ts";
import type { ChemicalsStore } from "../stores/ChemicalsStore.ts";
import type { ListSettingsStore } from "../stores/ListSettingsStore.ts";
import type { ChemicalCategory } from "../types/categories.ts";

export type ChemicalsListView = InventoryListView<ChemicalCategory>;

export class ChemicalsListViewModel extends InventoryListViewModel<ChemicalCategory, ChemicalItem> {
  constructor(
    store: ChemicalsStore,
    settingsStore: ListSettingsStore,
    columnsStore: InventoryColumnsStore,
    connectivity: InventoryConnectivity,
  ) {
    super(store, settingsStore, columnsStore, connectivity, {
      categories: CHEMICAL_CATEGORIES,
      defaultCategory: "laundry",
      labels: uk.categories.chemicals,
      tones: CATEGORY_TONES,
      statuses: uk.statuses,
      texts: { ...uk.chemicals, ...uk.itemTable },
    });
  }
}
