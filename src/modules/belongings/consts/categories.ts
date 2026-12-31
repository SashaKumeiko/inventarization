import { DEFAULT_CATEGORY_IDS } from "../../catalog/index.ts";

/**
 * Категорії кожного розділу речей (Q-23) у порядку показу; у кожного розділу є `"other"`. Перелік —
 * у каталозі (ADR-038); константа зникне, коли «Речі» братимуть категорії з `CatalogStore` (CAT-03).
 */
export const BELONGING_CATEGORIES = {
  clothes: DEFAULT_CATEGORY_IDS.clothes,
  hygiene: DEFAULT_CATEGORY_IDS.hygiene,
  electronics: DEFAULT_CATEGORY_IDS.electronics,
  documents: DEFAULT_CATEGORY_IDS.documents,
  toys: DEFAULT_CATEGORY_IDS.toys,
  otherBelongings: DEFAULT_CATEGORY_IDS.otherBelongings,
} as const;
