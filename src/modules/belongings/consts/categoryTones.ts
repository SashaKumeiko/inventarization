import type { TagTone } from "../../../shared/types/badgeTone.ts";
import type { BelongingCategory } from "../types/sections.ts";

/** Колір плашки категорії: сусідні категорії розділу — різні, «Інше» — нейтральне. */
export const BELONGING_CATEGORY_TONES: Record<BelongingCategory, TagTone> = {
  outerwear: "blue",
  everyday: "cyan",
  underwear: "violet",
  sport: "pink",
  shoes: "blue",
  care: "cyan",
  cosmetics: "pink",
  appliances: "violet",
  chargers: "blue",
  gadgets: "violet",
  identity: "blue",
  insurance: "cyan",
  tickets: "violet",
  cards: "pink",
  plush: "pink",
  construction: "blue",
  boardGames: "violet",
  outdoor: "cyan",
  bags: "blue",
  accessories: "pink",
  leisure: "cyan",
  other: "neutral",
};
