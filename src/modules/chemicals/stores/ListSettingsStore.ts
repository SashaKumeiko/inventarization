import { InventoryListSettingsStore } from "../../../shared/inventory/index.ts";

export class ListSettingsStore extends InventoryListSettingsStore {
  constructor() {
    super("chemicals.listSettings");
  }
}
