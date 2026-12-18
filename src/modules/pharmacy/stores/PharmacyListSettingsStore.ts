import { InventoryListSettingsStore } from "../../../shared/inventory/index.ts";

export class PharmacyListSettingsStore extends InventoryListSettingsStore {
  constructor() {
    super("pharmacy.listSettings");
  }
}
