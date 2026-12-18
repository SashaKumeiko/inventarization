/**
 * Статуси позиції (REQ-DATA-07): «є», «мало», «немає». Масив потрібен схемі
 * `shared/schemas/item.ts` для перевірки даних з Firestore; тексти й кольори задає інтерфейс.
 */
export const STATUSES = ["ok", "low", "urgent"] as const;
