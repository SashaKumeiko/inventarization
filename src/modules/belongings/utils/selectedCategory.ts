import type { BelongingCategoryOption } from "../types/sectionView.ts";

/**
 * Значення списку категорій у формі: вибране користувачем (`null` — ще не вибирав), поки така
 * категорія є серед варіантів, інакше — `fallback`. Каталог може змінитися, поки форма відкрита, а
 * `<select>` зі значенням поза варіантами показав би перший із них.
 */
export function selectedCategory(
  options: readonly BelongingCategoryOption[],
  chosen: string | null,
  fallback: string,
): string {
  return options.find(({ value }): boolean => value === chosen)?.value ?? fallback;
}
