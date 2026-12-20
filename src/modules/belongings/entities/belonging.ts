import type { BelongingCategory, BelongingSection } from "../types/sections.ts";

/**
 * Річ (`households/{householdId}/items/{id}`, REQ-DATA-09): без статусу запасу, пріоритету,
 * кількості й `inCart`. Категорія належить розділу `module` — так її звужує маппер.
 */
export interface Belonging {
  id: string;
  name: string;
  module: BelongingSection;
  category: BelongingCategory;
  updatedAt: Date;
  updatedBy: string;
}
