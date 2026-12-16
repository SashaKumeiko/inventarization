import { Settings } from "lucide-react";
import { uk } from "../../../shared/i18n/uk.ts";
import { SETTINGS_PATH } from "../../paths.ts";
import { appModules } from "../../registry/appModules.ts";
import { buildNavItems } from "../../registry/navigation.ts";
import type { NavEntry } from "../../registry/types.ts";

/** Пункт «Налаштування» належить оболонці, а не модулю; стоїть на панелі останнім. */
const settingsNavEntry: NavEntry = {
  path: SETTINGS_PATH,
  label: uk.nav.settings,
  icon: Settings,
  order: 100,
};

// Реєстр статичний, тож пункти рахуються один раз під час завантаження модуля.
const navItems = buildNavItems([
  ...appModules.flatMap((module) => (module.nav ? [module.nav] : [])),
  settingsNavEntry,
]);

export interface AppLayoutViewModel {
  appTitle: string;
  navAriaLabel: string;
  navItems: readonly NavEntry[];
}

export function useAppLayoutViewModel(): AppLayoutViewModel {
  return {
    appTitle: uk.app.title,
    navAriaLabel: uk.nav.ariaLabel,
    navItems,
  };
}
