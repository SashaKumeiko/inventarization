import { BELONGING_CATEGORIES } from "../consts/categories.ts";
import type { BelongingCategoryOf, BelongingSection } from "../types/sections.ts";

/** Категорії розділу в порядку показу (Q-23). */
export function sectionCategories<S extends BelongingSection>(
  section: S,
): readonly BelongingCategoryOf<S>[] {
  return BELONGING_CATEGORIES[section];
}

/** Категорія розділу з таким id або `null`, якщо в розділі такої немає. */
export function findSectionCategory<S extends BelongingSection>(
  section: S,
  category: string,
): BelongingCategoryOf<S> | null {
  return sectionCategories(section).find((known): boolean => known === category) ?? null;
}
