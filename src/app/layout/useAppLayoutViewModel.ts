import { uk } from "../../shared/i18n/uk.ts";
import { appModules } from "../registry/appModules.ts";
import { buildNavItems } from "../registry/navigation.ts";
import type { NavItem } from "../registry/types.ts";

// Реєстр статичний, тож пункти рахуються один раз під час завантаження модуля.
const navItems = buildNavItems(appModules);

export interface AppLayoutViewModel {
  appTitle: string;
  navAriaLabel: string;
  navItems: readonly NavItem[];
}

export function useAppLayoutViewModel(): AppLayoutViewModel {
  return {
    appTitle: uk.app.title,
    navAriaLabel: uk.nav.ariaLabel,
    navItems,
  };
}
