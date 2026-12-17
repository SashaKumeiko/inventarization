/**
 * Заглушка `virtual:pwa-register` для Vitest (alias у vite.config.ts): під Vitest віртуальний
 * модуль vite-plugin-pwa не завантажується, а тести імпортують ланцюжок до `ServiceWorkerApi`
 * (через `app/pwa/composition.ts`). Service worker у jsdom усе одно недоступний: тести передають
 * `UpdateStore` підмінений api (ADR-028).
 */
export const registerSW: typeof import("virtual:pwa-register").registerSW =
  (): (() => Promise<void>) => (): Promise<void> =>
    Promise.resolve();
