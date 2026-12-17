import { registerSW } from "virtual:pwa-register";
import { shouldCheckForUpdate } from "./updateCheck.ts";

export interface ServiceWorkerControl {
  /** Активує нову версію і перезавантажує сторінку. Викликати лише за дією користувача. */
  activateUpdate: () => Promise<void>;
}

/** Шукає нову версію, коли застосунок повертається на екран (не частіше ніж раз на годину). */
function checkForUpdatesWhenVisible(registration: ServiceWorkerRegistration): void {
  let lastCheckAt = Date.now();
  document.addEventListener("visibilitychange", (): void => {
    const now = Date.now();
    const visible = document.visibilityState === "visible";
    if (!shouldCheckForUpdate({ visible, online: navigator.onLine, lastCheckAt, now })) {
      return;
    }
    lastCheckAt = now;
    // Знайдена нова версія прийде через onNeedRefresh. Невдала перевірка не заважає роботі:
    // наступна спроба — під час наступного повернення до застосунку.
    registration.update().catch((): undefined => undefined);
  });
}

/**
 * Доступ до service worker, який генерує vite-plugin-pwa (`registerType: 'prompt'`, ADR-016).
 * Єдине місце, де імпортується `virtual:pwa-register`.
 */
export class ServiceWorkerApi {
  /**
   * Реєструє service worker.
   *
   * @param onNeedRefresh нова версія завантажена й чекає, поки користувач погодиться оновитися.
   */
  register(onNeedRefresh: () => void): ServiceWorkerControl {
    const updateServiceWorker = registerSW({
      onNeedRefresh,
      onRegisteredSW: (_swScriptUrl, registration): void => {
        if (registration) {
          checkForUpdatesWhenVisible(registration);
        }
      },
    });
    return { activateUpdate: (): Promise<void> => updateServiceWorker() };
  }
}
