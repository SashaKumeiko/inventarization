import { InventoryStore } from "../../../shared/inventory/index.ts";
import type { ChemicalItem } from "../entities/chemicalItem.ts";
import type { ChemicalCategory } from "../types/categories.ts";

export class ChemicalsStore extends InventoryStore<ChemicalItem, ChemicalCategory> {}

