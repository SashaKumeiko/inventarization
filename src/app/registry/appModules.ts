import { House, Settings } from "lucide-react";
import { uk } from "../../shared/i18n/uk.ts";
import { HomeScreen } from "../screens/HomeScreen.tsx";
import { SettingsScreen } from "../screens/SettingsScreen.tsx";
import type { AppModule } from "./types.ts";

/**
 * Реєстр модулів застосунку (ADR-015). Новий модуль додається одним записом тут:
 * маршрути беруться з його `index.ts`, інші модулі не змінюються.
 * Поки що тут лише екрани-заглушки самої оболонки.
 */
export const appModules: readonly AppModule[] = [
  {
    id: "home",
    routes: [{ index: true, Component: HomeScreen }],
    nav: { path: "/", label: uk.nav.home, icon: House, order: 10 },
  },
  {
    id: "settings",
    routes: [{ path: "settings", Component: SettingsScreen }],
    nav: { path: "/settings", label: uk.nav.settings, icon: Settings, order: 100 },
  },
];
