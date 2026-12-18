import { CircleUserRound } from "lucide-react";
import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import type { ConnectivityStore } from "../../connectivity/index.ts";
import { SETTINGS_PATH } from "../../paths.ts";
import { buildNavItems } from "../../registry/navigation.ts";
import type { AppModule, NavEntry } from "../../registry/types.ts";

/** Пункт «Налаштування» належить оболонці, а не модулю; стоїть на панелі останнім. */
const settingsNavEntry: NavEntry = {
  path: SETTINGS_PATH,
  label: uk.nav.settings,
  icon: CircleUserRound,
  order: 100,
};

export interface AppLayoutView {
  appTitle: string;
  /** Текст індикатора офлайну; `null` — мережа є. */
  offlineMessage: string | null;
  navAriaLabel: string;
  navItems: readonly NavEntry[];
}

/**
 * Макет екранів учасника: шапка з індикатором офлайну й нижня панель з пунктами модулів і
 * «Налаштуваннями».
 */
export class AppLayoutViewModel extends ViewModel<AppLayoutView> {
  private readonly connectivity: ConnectivityStore;
  private readonly modules: readonly AppModule[];

  constructor(connectivity: ConnectivityStore, modules: readonly AppModule[]) {
    super([connectivity.state]);
    this.connectivity = connectivity;
    this.modules = modules;
  }

  protected createView(): AppLayoutView {
    return {
      appTitle: uk.app.title,
      offlineMessage: this.connectivity.state.getState().online ? null : uk.connectivity.offline,
      navAriaLabel: uk.nav.ariaLabel,
      navItems: buildNavItems([
        ...this.modules.flatMap((module): NavEntry[] => (module.nav ? [module.nav] : [])),
        settingsNavEntry,
      ]),
    };
  }
}
