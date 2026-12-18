import { InventoryCategoryMapper } from "../../../shared/inventory/index.ts";
import { GROCERY_CATEGORIES } from "../consts/categories.ts";
import type { GroceryCategory } from "../types/categories.ts";

export class GroceriesMapper extends InventoryCategoryMapper<GroceryCategory> {
  constructor() {
    super("groceries", GROCERY_CATEGORIES, "other");
  }
}
