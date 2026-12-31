import { CATEGORY_TONES, OTHER_CATEGORY_TONE } from "../consts/categoryTones.ts";
import { OTHER_CATEGORY_ID } from "../consts/defaultCategories.ts";
import type { CatalogSection, Category } from "../entities/section.ts";
import type { CategoryTone } from "../types/catalog.ts";
import { visibleCategories } from "./categories.ts";
import { orderBetween } from "./order.ts";

const TONES: readonly CategoryTone[] = CATEGORY_TONES.filter(
  (tone): boolean => tone !== OTHER_CATEGORY_TONE,
);

/**
 * Місце й колір нової категорії розділу (REQ-CAT-05). Місце — перед «Інше»; якщо проміжного порядку
 * немає — на 1 далі за останню: «Інше» останнє за будь-якого порядку (`buildCatalog`).
 */
export function newCategoryPlace(
  section: Pick<CatalogSection, "categories">,
): Pick<Category, "order" | "tone"> {
  const visible = visibleCategories(section);
  const otherIndex = visible.findIndex(({ id }): boolean => id === OTHER_CATEGORY_ID);
  const last = visible[otherIndex - 1];
  const other = visible[otherIndex];
  return {
    order: orderBetween(last?.order, other?.order) ?? (last?.order ?? 0) + 1,
    tone: rarestTone(
      visible.filter(({ id }): boolean => id !== OTHER_CATEGORY_ID),
      last?.tone,
    ),
  };
}

/** Найрідший колір; за рівності — не `lastTone` і перший у порядку `CATEGORY_TONES`. */
function rarestTone(
  categories: readonly Category[],
  lastTone: CategoryTone | undefined,
): CategoryTone {
  const count = (tone: CategoryTone): number =>
    categories.filter((category): boolean => category.tone === tone).length;
  const fewest = Math.min(...TONES.map(count));
  const rarest = TONES.filter((tone): boolean => count(tone) === fewest);
  return rarest.find((tone): boolean => tone !== lastTone) ?? rarest[0] ?? CATEGORY_TONES[0];
}
