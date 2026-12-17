import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Глобальні API Vitest вимкнені (імпорти явні), тому автоматичне очищення
// @testing-library/react не реєструється само: прибираємо відрендерене після кожного тесту.
afterEach((): void => {
  cleanup();
});
