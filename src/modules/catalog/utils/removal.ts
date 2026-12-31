import { OTHER_CATEGORY_ID } from "../consts/defaultCategories.ts";
import { MAX_BATCH_WRITES } from "../consts/limits.ts";
import type { CatalogItem } from "../entities/catalogItem.ts";
import type { CatalogSection, Category } from "../entities/section.ts";
import type { CatalogState } from "../types/catalogState.ts";
import type { CategoryRemovalObstacle, SectionRemovalObstacle } from "../types/removalObstacle.ts";
import { isBuiltInSection } from "./defaults.ts";
import { isLastVisible } from "./sections.ts";

/** Скільки позицій вміщує batch видалення: ще один запис — сама категорія. */
export const MAX_REMOVED_CATEGORY_ITEMS = MAX_BATCH_WRITES - 1;

type CategoryKey = Pick<Category, "id" | "sectionId">;

/**
 * Позиції, у яких записано саме цю категорію. Позицій прихованих раніше й невідомих категорій тут
 * немає, хоч їх і показано в «Інше»: видалення іншої категорії їх не змінює.
 */
export function categoryItems(
  { id, sectionId }: CategoryKey,
  items: readonly CatalogItem[],
): readonly CatalogItem[] {
  return items.filter((item): boolean => item.sectionId === sectionId && item.categoryId === id);
}

/**
 * Чому категорію не можна видалити; `null` — можна. Позиції й категорія змінюються одним batch, тож
 * коли він усіх не вмістить, не змінюється нічого: кілька batch могли б виконатися не всі. Позицій з
 * кешу досить: та, якої він не знав, покажеться в «Інше» й лишиться робочою (ADR-042).
 */
export function categoryRemovalObstacle(
  category: CategoryKey,
  items: readonly CatalogItem[] | null,
): CategoryRemovalObstacle | null {
  if (category.id === OTHER_CATEGORY_ID) return "permanent";
  if (items === null) return "itemsUnknown";
  return categoryItems(category, items).length > MAX_REMOVED_CATEGORY_ITEMS ? "tooManyItems" : null;
}

/**
 * Чому розділ не можна видалити; `null` — можна: він власний, не останній видимий серед `siblings`
 * (розділів його сторінки), і сервер підтвердив, що в ньому немає жодної позиції, зокрема з
 * прихованою чи невідомою категорією (REQ-CAT-03).
 */
export function sectionRemovalObstacle(
  siblings: readonly CatalogSection[],
  sectionId: string,
  { items, itemsConfirmed }: Pick<CatalogState, "items" | "itemsConfirmed">,
): SectionRemovalObstacle | null {
  if (isBuiltInSection(sectionId)) return "permanent";
  if (items?.some((item): boolean => item.sectionId === sectionId)) return "notEmpty";
  if (isLastVisible(siblings, sectionId)) return "lastVisible";
  return itemsConfirmed ? null : "itemsUnconfirmed";
}
