import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// jsdom не має matchMedia: заглушка відповідає «не підходить» на будь-який запит. Тести в
// середовищі node (лінтер, lint/__tests__) вікна не мають.
if (typeof window !== "undefined") {
  window.matchMedia = (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: (): void => {},
    removeListener: (): void => {},
    addEventListener: (): void => {},
    removeEventListener: (): void => {},
    dispatchEvent: (): boolean => false,
  });
}

// Глобальні API Vitest вимкнені (імпорти явні), тому автоматичне очищення
// @testing-library/react не реєструється само: прибираємо відрендерене після кожного тесту.
afterEach((): void => {
  cleanup();
});
