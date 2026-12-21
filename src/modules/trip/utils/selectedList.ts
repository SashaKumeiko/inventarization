import type { TripList } from "../entities/tripList.ts";
import { byName } from "../../../shared/utils/compareItems.ts";

/** Активні списки за назвою — так їх показує вибір списку (REQ-TRIP-01). */
export function activeListsByName(lists: readonly TripList[]): readonly TripList[] {
  return lists.filter(({ archivedAt }): boolean => archivedAt === null).toSorted(byName);
}

/**
 * Вибраний список сторінки: збережений на телефоні, якщо такий є; інакше перший активний за
 * назвою (REQ-TRIP-01). Спільний для шапки й розділів, щоб вони не розійшлися.
 */
export function findSelectedList(
  lists: readonly TripList[],
  savedId: string | null,
): TripList | undefined {
  return lists.find(({ id }): boolean => id === savedId) ?? activeListsByName(lists)[0];
}
