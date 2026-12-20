import type { TagTone } from "../../../shared/types/badgeTone.ts";
import type { ChemicalCategory } from "../types/categories.ts";

/** Колір плашки категорії в таблиці. */
export const CATEGORY_TONES: Record<ChemicalCategory, TagTone> = {
  laundry: "blue",
  kitchen: "violet",
  bathroom: "cyan",
  cleaning: "pink",
  childCare: "blue",
  babyLaundry: "blue",
  other: "neutral",
};
