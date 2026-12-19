import {
  InventoryListViewModel,
  type InventoryColumnsStore,
  type InventoryConnectivity,
  type InventoryEntry,
} from "../../../shared/inventory/index.ts";
import { PHARMACY_LIST_CONFIG } from "../consts/listConfig.ts";
import type { PharmacyListSettingsStore } from "../stores/PharmacyListSettingsStore.ts";
import type { PharmacyStore } from "../stores/PharmacyStore.ts";
import type { PharmacyCategory } from "../types/categories.ts";

export class PharmacyListViewModel extends InventoryListViewModel<
  PharmacyCategory,
  InventoryEntry<PharmacyCategory>
> {
  constructor(
    store: PharmacyStore,
    settings: PharmacyListSettingsStore,
    columns: InventoryColumnsStore,
    connectivity: InventoryConnectivity,
  ) {
    super(store, settings, columns, connectivity, PHARMACY_LIST_CONFIG);
  }
}
