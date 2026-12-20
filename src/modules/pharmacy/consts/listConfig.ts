import { uk } from "../../../shared/i18n/uk.ts";
import type { InventoryListConfig } from "../../../shared/inventory/index.ts";
import { PHARMACY_CATEGORIES } from "./categories.ts";
import type { PharmacyCategory } from "../types/categories.ts";

export const PHARMACY_LIST_CONFIG: InventoryListConfig<PharmacyCategory> = {
  categories: PHARMACY_CATEGORIES,
  defaultCategory: "pain",
  labels: uk.categories.pharmacy,
  statuses: uk.statuses,
  texts: { ...uk.chemicals, ...uk.itemTable, ...uk.pharmacy },
  tones: {
    pain: "blue",
    fever: "pink",
    antiseptics: "cyan",
    dressings: "violet",
    allergy: "violet",
    stomach: "blue",
    skin: "pink",
    vitamins: "cyan",
    child: "blue",
    other: "neutral",
  },
};
