import type { Item } from "../../../shared/entities/item.ts";
import type { ChemicalCategory } from "../types/categories.ts";

/**
 * Позиція хімії: `Item` з категорією з переліку модуля. Поле `module` не потрібне — усі позиції
 * модуля мають `"chemicals"`, його ставить маппер під час запису.
 */
export interface ChemicalItem extends Omit<Item, "module" | "category"> {
  category: ChemicalCategory;
}
