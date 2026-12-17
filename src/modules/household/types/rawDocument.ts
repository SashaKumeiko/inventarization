/**
 * Знімок документа з підписки api: `raw` — сирі дані або `null`, якщо документа немає;
 * `fromCache` — дані з офлайн-кешу без підтвердження сервера; `hasPendingWrites` — є локальний
 * запис, якого сервер ще не підтвердив.
 */
export interface RawDocument {
  raw: unknown;
  fromCache: boolean;
  hasPendingWrites: boolean;
}
