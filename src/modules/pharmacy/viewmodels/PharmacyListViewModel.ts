import {
  InventoryListViewModel,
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
    connectivity: InventoryConnectivity,
  ) {
    super(store, settings, connectivity, PHARMACY_LIST_CONFIG);
  }
}
