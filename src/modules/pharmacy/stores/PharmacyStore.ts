import { InventoryStore, type InventoryEntry } from "../../../shared/inventory/index.ts";
import type { PharmacyCategory } from "../types/categories.ts";

export class PharmacyStore extends InventoryStore<
  InventoryEntry<PharmacyCategory>,
  PharmacyCategory
> {}
