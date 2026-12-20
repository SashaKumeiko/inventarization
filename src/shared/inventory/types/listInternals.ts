import type { ViewSource } from "../../viewmodel/ViewModel.ts";
import type { InventoryColumnSettings, InventorySortSettings } from "./list.ts";

export interface FrozenOrder {
  ids: readonly string[];
}

export interface SettingsSource {
  state: Omit<ViewSource, "getState"> & { getState: () => InventorySortSettings };
  update: (changes: Partial<InventorySortSettings>) => void;
}

export interface ColumnsSource {
  state: Omit<ViewSource, "getState"> & { getState: () => InventoryColumnSettings };
  update: (changes: Partial<InventoryColumnSettings>) => void;
}
