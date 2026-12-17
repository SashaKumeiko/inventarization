import { Settings } from "lucide-react";
import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { SETTINGS_PATH } from "../../paths.ts";
import { buildNavItems } from "../../registry/navigation.ts";
import type { AppModule, NavEntry } from "../../registry/types.ts";

/** Пункт «Налаштування» належить оболонці, а не модулю; стоїть на панелі останнім. */
const settingsNavEntry: NavEntry = {
  path: SETTINGS_PATH,
  label: uk.nav.settings,
  icon: Settings,
  order: 100,
};

export interface AppLayoutView {
  appTitle: string;
  navAriaLabel: string;
  navItems: readonly NavEntry[];
}

/**
 * Макет екранів учасника: шапка й нижня панель з пунктами модулів і «Налаштуваннями». Реєстр
 * статичний, тож джерел стану немає, а знімок рахується один раз.
 */
export class AppLayoutViewModel extends ViewModel<AppLayoutView> {
  private readonly modules: readonly AppModule[];

  constructor(modules: readonly AppModule[]) {
    super();
    this.modules = modules;
  }

  protected createView(): AppLayoutView {
    return {
      appTitle: uk.app.title,
      navAriaLabel: uk.nav.ariaLabel,
      navItems: buildNavItems([
        ...this.modules.flatMap((module): NavEntry[] => (module.nav ? [module.nav] : [])),
        settingsNavEntry,
      ]),
    };
  }
}
