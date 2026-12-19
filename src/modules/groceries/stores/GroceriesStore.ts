import { InventoryStore, type InventoryEntry } from "../../../shared/inventory/index.ts";
import type { GroceryCategory } from "../types/categories.ts";

export class GroceriesStore extends InventoryStore<
  InventoryEntry<GroceryCategory>,
  GroceryCategory
> {}
