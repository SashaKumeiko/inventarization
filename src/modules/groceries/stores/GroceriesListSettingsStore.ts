import { InventoryListSettingsStore } from "../../../shared/inventory/index.ts";

export class GroceriesListSettingsStore extends InventoryListSettingsStore {
  constructor() {
    super("groceries.listSettings");
  }
}
