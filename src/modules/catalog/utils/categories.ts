import { OTHER_CATEGORY_ID } from "../consts/defaultCategories.ts";
import type { SelectOption } from "../../../shared/types/select.ts";
import type { Category } from "../entities/section.ts";
import type { ShownSection } from "../types/shownSection.ts";
import { otherCategory } from "./defaults.ts";

/** Категорії, які можна вибрати: у порядку показу, без прихованих (видалених вбудованих). */
export function visibleCategories({
  categories,
}: Pick<ShownSection, "categories">): readonly Category[] {
  return categories.filter(({ hidden }): boolean => !hidden);
}

/** Видимі категорії розділу — варіанти списку у формі й картці позиції. */
export function categoryOptions(section: Pick<ShownSection, "categories">): SelectOption<string>[] {
  return visibleCategories(section).map(({ id, name }): SelectOption<string> => ({
    value: id,
    label: name,
  }));
}

/** Чи можна вибрати категорію в розділі: вона є і не прихована. */
export function isOffered(section: Pick<ShownSection, "categories">, categoryId: string): boolean {
  return visibleCategories(section).some(({ id }): boolean => id === categoryId);
}

/**
 * Категорія, якою показується позиція розділу: прихована чи невідома (видалена, ще не завантажена
 * або з новішої версії) — «Інше». У базі категорія позиції лишається своєю.
 */
export function shownCategory(
  section: Pick<ShownSection, "id" | "categories">,
  categoryId: string,
): Category {
  const categories = visibleCategories(section);
  const find = (id: string): Category | undefined =>
    categories.find((category): boolean => category.id === id);
  // «Інше» є в кожному розділі (`buildCatalog`); останній варіант — лише для типу.
  return find(categoryId) ?? find(OTHER_CATEGORY_ID) ?? otherCategory(section.id);
}

/**
 * Місце категорії в розділі для сортування: прихована чи невідома — разом з «Інше», а якщо «Інше» в
 * розділі немає — після всіх, як невідомий розділ у `sectionPosition`.
 */
export function categoryPosition(
  section: Pick<ShownSection, "id" | "categories">,
  categoryId: string,
): number {
  const shownId = shownCategory(section, categoryId).id;
  const position = section.categories.findIndex(({ id }): boolean => id === shownId);
  return position === -1 ? section.categories.length : position;
}

/**
 * Категорія, яку записує картка позиції (запасу, покупки чи речі): вибрана `chosenId`, якщо її видно в розділі й вона не та,
 * яку вже показано замість `currentId`; інакше — `currentId`, тобто без зміни. Тож категорія, яку
 * сховали, поки картка відкрита, не заважає записати решту полів.
 */
export function chosenCategory(
  section: Pick<ShownSection, "id" | "categories">,
  currentId: string,
  chosenId: string,
): string {
  return isOffered(section, chosenId) && chosenId !== shownCategory(section, currentId).id
    ? chosenId
    : currentId;
}
