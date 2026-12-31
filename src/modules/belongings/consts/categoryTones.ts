import type { TagTone } from "../../../shared/types/badgeTone.ts";
import { DEFAULT_CATEGORY_TONES } from "../../catalog/index.ts";
import type { BelongingCategory } from "../types/sections.ts";

/** Колір плашки категорії — з каталогу; id категорій різних розділів, крім «Інше», не повторюються. */
export const BELONGING_CATEGORY_TONES: Record<BelongingCategory, TagTone> = {
  ...DEFAULT_CATEGORY_TONES.clothes,
  ...DEFAULT_CATEGORY_TONES.hygiene,
  ...DEFAULT_CATEGORY_TONES.electronics,
  ...DEFAULT_CATEGORY_TONES.documents,
  ...DEFAULT_CATEGORY_TONES.toys,
  ...DEFAULT_CATEGORY_TONES.otherBelongings,
};
