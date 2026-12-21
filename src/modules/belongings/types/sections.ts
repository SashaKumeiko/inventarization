import type { BELONGING_CATEGORIES } from "../consts/categories.ts";
import type { BELONGING_SECTIONS } from "../consts/sections.ts";

/** Розділ речей — значення поля `module`. */
export type BelongingSection = (typeof BELONGING_SECTIONS)[number];

/** Категорія розділу `S` (Q-23): форма й картка речі пропонують і приймають лише такі. */
export type BelongingCategoryOf<S extends BelongingSection> =
  (typeof BELONGING_CATEGORIES)[S][number];

/** Категорія будь-якого розділу; відповідність розділу перевіряють маппер і `firestore.rules`. */
export type BelongingCategory = BelongingCategoryOf<BelongingSection>;
