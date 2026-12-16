/**
 * Заглушка `virtual:pwa-register` для Vitest (alias у vite.config.ts): під Vitest віртуальний
 * модуль vite-plugin-pwa не завантажується, а тест оболонки (routes.test.tsx) рендерить підказку
 * оновлення разом з усім ланцюжком до `serviceWorkerApi`. Service worker у jsdom усе одно
 * недоступний. Тести логіки оновлення підміняють `serviceWorkerApi` через `vi.mock`.
 */
export const registerSW: typeof import("virtual:pwa-register").registerSW = () => () =>
  Promise.resolve();
