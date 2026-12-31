import { uk } from "../../../shared/i18n/uk.ts";
import type { InventoryListConfig } from "../../../shared/inventory/index.ts";
import { DEFAULT_CATEGORY_TONES } from "../../catalog/index.ts";
import type { GroceryCategory } from "../types/categories.ts";
import { GROCERY_CATEGORIES } from "./categories.ts";

export const GROCERY_LIST_CONFIG: InventoryListConfig<GroceryCategory> = {
  categories: GROCERY_CATEGORIES,
  defaultCategory: "produce",
  labels: uk.categories.groceries,
  statuses: uk.statuses,
  texts: { ...uk.chemicals, ...uk.itemTable, ...uk.groceries },
  tones: DEFAULT_CATEGORY_TONES.groceries,
};
