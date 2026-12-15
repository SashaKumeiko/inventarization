/// <reference types="vitest/config" />
import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test/setup.ts"],
    // Фіксований часовий пояс: тести дат не залежать від машини, а Київ (UTC+2/+3)
    // відрізняється від UTC, тож помилка «дата в UTC замість локальної» буде помітна.
    env: { TZ: "Europe/Kyiv" },
  },
});
