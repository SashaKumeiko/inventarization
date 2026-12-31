import { OTHER_CATEGORY_ID } from "../consts/defaultCategories.ts";
import type { CatalogSection, Category } from "../entities/section.ts";
import { otherCategory } from "./defaults.ts";

/** Категорії, які можна вибрати: у порядку показу, без прихованих (видалених вбудованих). */
export function visibleCategories({ categories }: CatalogSection): readonly Category[] {
  return categories.filter(({ hidden }): boolean => !hidden);
}

/**
 * Категорія, якою показується позиція розділу: прихована чи невідома (видалена, ще не завантажена
 * або з новішої версії) — «Інше». У базі категорія позиції лишається своєю.
 */
export function shownCategory(section: CatalogSection, categoryId: string): Category {
  const categories = visibleCategories(section);
  const find = (id: string): Category | undefined =>
    categories.find((category): boolean => category.id === id);
  // «Інше» є в кожному розділі (`buildCatalog`); останній варіант — лише для типу.
  return find(categoryId) ?? find(OTHER_CATEGORY_ID) ?? otherCategory(section.id);
}
