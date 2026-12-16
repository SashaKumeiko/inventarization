/**
 * Чому не вдався вхід (AUTH-02). Доменний код замість коду Firebase: його повертає `authApi`,
 * а viewmodel перетворює на текст. Скасування входу користувачем — не помилка, api повертає `null`.
 * `configuration` — адресу чи провайдер не налаштовано у Firebase (docs/GUIDE.md).
 */
export type SignInError = "network" | "storageUnavailable" | "configuration" | "unknown";
