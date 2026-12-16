import { defineConfig } from "vitest/config";

// Тести на емуляторах (і Java): firestore.rules (ADR-017) і api-модулів (*.emulator.test.ts,
// ADR-021). Запуск — `npm run test:rules`, що піднімає емулятори через `firebase emulators:exec`.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/rules/**/*.test.ts", "src/**/*.emulator.test.ts"],
    // Усі файли працюють з одними емуляторами і проєктом: паралельно вони заважали б одне одному.
    fileParallelism: false,
  },
});
