import {
  InventoryListViewModel,
  type InventoryColumnsStore,
  type InventoryConnectivity,
  type InventoryEntry,
} from "../../../shared/inventory/index.ts";
import { GROCERY_LIST_CONFIG } from "../consts/listConfig.ts";
import type { GroceriesListSettingsStore } from "../stores/GroceriesListSettingsStore.ts";
import type { GroceriesStore } from "../stores/GroceriesStore.ts";
import type { GroceryCategory } from "../types/categories.ts";

export class GroceriesListViewModel extends InventoryListViewModel<
  GroceryCategory,
  InventoryEntry<GroceryCategory>
> {
  constructor(
    store: GroceriesStore,
    settings: GroceriesListSettingsStore,
    columns: InventoryColumnsStore,
    connectivity: InventoryConnectivity,
  ) {
    super(store, settings, columns, connectivity, GROCERY_LIST_CONFIG);
  }
}
