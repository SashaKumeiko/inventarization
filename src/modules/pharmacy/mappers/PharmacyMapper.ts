import { InventoryCategoryMapper } from "../../../shared/inventory/index.ts";
import { PHARMACY_CATEGORIES } from "../consts/categories.ts";
import type { PharmacyCategory } from "../types/categories.ts";

export class PharmacyMapper extends InventoryCategoryMapper<PharmacyCategory> {
  constructor() {
    super("pharmacy", PHARMACY_CATEGORIES, "other");
  }
}
