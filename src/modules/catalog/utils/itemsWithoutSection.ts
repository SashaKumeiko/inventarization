import type { CatalogItem } from "../entities/catalogItem.ts";
import type { CatalogState } from "../types/catalogState.ts";

/**
 * Позиції, розділу яких уже немає: його видалили, поки інший телефон додавав позицію (CAT-09). Поки
 * розділи не підтвердив сервер, порожньо: невідомий розділ може бути лише ще не завантаженим. Розділ
 * з пошкодженим документом є, хоч його й не показано.
 */
export function itemsWithoutSection({
  sections,
  sectionsConfirmed,
  sectionDocumentIds,
  items,
  loading,
  loadFailed,
}: CatalogState): readonly CatalogItem[] {
  if (loading || loadFailed || !sectionsConfirmed || items === null) {
    return [];
  }
  const known = new Set([
    ...[...sections.stocks, ...sections.belongings].map(({ id }): string => id),
    ...sectionDocumentIds,
  ]);
  return items.filter(({ sectionId }): boolean => !known.has(sectionId));
}
