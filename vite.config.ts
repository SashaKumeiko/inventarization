import { fileURLToPath } from "node:url";
import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { configDefaults } from "vitest/config";
import { readFirebaseEnv } from "./src/shared/firebase/config.ts";
import { uk } from "./src/shared/i18n/uk.ts";

// На Netlify збірка без змінних Firebase падає, а не публікує непрацездатний застосунок (ADR-020).
if (process.env.NETLIFY === "true") {
  readFirebaseEnv(process.env);
}

export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    // PWA: маніфест, service worker і оновлення за підказкою (ADR-016). Опції, що збігаються
    // з типовими (scope, navigateFallback на index.html, cleanupOutdatedCaches), не повторюємо.
    VitePWA({
      // Нова версія чекає, поки користувач натисне «Оновити» (src/app/pwa).
      registerType: "prompt",
      // Іконки з public/, яких немає в маніфесті, але які потрібні офлайн.
      includeAssets: ["favicon.svg", "apple-touch-icon-180x180.png"],
      manifest: {
        name: uk.app.title,
        short_name: uk.app.shortTitle,
        description: uk.app.description,
        lang: "uk",
        dir: "ltr",
        start_url: "/",
        display: "standalone",
        // Колір шапки (--color-surface) і фону (--color-bg) світлої теми з theme.css.
        theme_color: "#ffffff",
        background_color: "#f5f6f8",
        icons: [
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // Службові сторінки Firebase Auth (/__/auth/*) мають іти в мережу, а не підмінятися
        // на index.html, інакше вхід не завершиться (AUTH-02).
        navigateFallbackDenylist: [/^\/__\//],
      },
    }),
  ],
  build: {
    // Firebase SDK — окремий чанк, більший за типовий ліміт попередження (ADR-017).
    chunkSizeWarningLimit: 650,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: "firebase", test: /node_modules[\\/]@?firebase[\\/]/ }],
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    // Тести api на емуляторі запускає `npm run test:rules` (vitest.rules.config.ts, ADR-021).
    exclude: [...configDefaults.exclude, "src/**/*.emulator.test.ts"],
    setupFiles: ["src/test/setup.ts"],
    // Віртуальний модуль vite-plugin-pwa під Vitest не завантажується — підставляємо заглушку.
    alias: {
      "virtual:pwa-register": fileURLToPath(
        new URL("src/test/virtualPwaRegister.ts", import.meta.url),
      ),
    },
    // Фіксований часовий пояс: тести дат не залежать від машини, а Київ (UTC+2/+3)
    // відрізняється від UTC, тож помилка «дата в UTC замість локальної» буде помітна.
    env: { TZ: "Europe/Kyiv" },
  },
});
