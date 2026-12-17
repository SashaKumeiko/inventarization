/**
 * Опції `snapshot.data()` для api. Запис, ще не підтверджений сервером, має
 * `serverTimestamp()` = null; "estimate" дає локальний час, тож документ з офлайн-кешу проходить
 * маппер так само, як підтверджений (ADR-023).
 */
export const snapshotOptions = { serverTimestamps: "estimate" } as const;
