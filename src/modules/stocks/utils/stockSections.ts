import { MODULE_IDS } from "../../../shared/consts/item.ts";
import type { ModuleId } from "../../../shared/types/module.ts";
import type { CatalogSection, CatalogSections } from "../../catalog/index.ts";

/** Розділ запасів, позиції якого вже розуміє `ItemSchema`. */
export interface StockSection extends CatalogSection {
  id: ModuleId;
}

/**
 * Розділи «Запасів» у порядку каталогу, зокрема приховані. Власні пропускає, поки `ItemSchema`
 * приймає лише `MODULE_IDS` (CAT-05).
 */
export function stockSections({ stocks }: CatalogSections): readonly StockSection[] {
  return stocks.filter((section): section is StockSection =>
    MODULE_IDS.some((id): boolean => id === section.id),
  );
}
