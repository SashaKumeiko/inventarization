import { defineConfig } from "vitest/config";

// Тести firestore.rules (ADR-017): окремий набір, бо потребує емулятора Firestore (і Java).
// Запуск — `npm run test:rules`, що піднімає емулятор через `firebase emulators:exec`.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/rules/**/*.test.ts"],
    // Усі файли працюють з одним емулятором і проєктом: паралельно вони заважали б одне одному.
    fileParallelism: false,
  },
});
