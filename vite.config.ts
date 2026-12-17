import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type UserConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { configDefaults } from "vitest/config";
import { readFirebaseEnv } from "./src/shared/firebase/config.ts";
import { uk } from "./src/shared/i18n/uk.ts";

export default defineConfig(({ mode }): UserConfig => {
  // Збірка для деплою без змінних Firebase або з конфігом не того проєкту падає (ADR-024).
  if (mode === "deploy") {
    const { projectId, authDomain } = readFirebaseEnv(loadEnv(mode, process.cwd()));
    const firebaserc: { projects?: { prod?: unknown } } = JSON.parse(
      readFileSync(new URL(".firebaserc", import.meta.url), "utf8"),
    );
    if (projectId !== firebaserc.projects?.prod) {
      throw new Error(
        `VITE_FIREBASE_PROJECT_ID (${projectId}) не збігається з проєктом prod у .firebaserc.`,
      );
    }
    if (authDomain !== `${projectId}.firebaseapp.com`) {
      throw new Error(
        `VITE_FIREBASE_AUTH_DOMAIN має бути ${projectId}.firebaseapp.com — домен застосунку на Firebase Hosting.`,
      );
    }
  }

  return {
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
    server: {
      // Windows не дає перейменувати папку, за якою стежить Vite, і export емуляторів падає з
      // EPERM (ADR-017).
      watch: { ignored: ["**/firebase-export-*/**"] },
    },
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
      // lint/__tests__ — тест меж шарів над lint/__fixtures__ (ADR-028).
      include: ["src/**/*.test.{ts,tsx}", "lint/**/*.test.ts"],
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
  };
});
