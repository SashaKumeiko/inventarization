import { CircleUserRound } from "lucide-react";
import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import type { ConnectivityStore } from "../../connectivity/index.ts";
import { SETTINGS_PATH, SHOPPING_PATH } from "../../paths.ts";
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
  navItems: readonly (NavEntry & { count: number | null; ariaLabel: string })[];
}

interface ShoppingCountSource extends ViewSource {
  getState: () => { items: readonly unknown[] };
}

/**
 * Макет екранів учасника: шапка з індикатором офлайну й нижня панель з пунктами модулів і
 * «Налаштуваннями».
 */
export class AppLayoutViewModel extends ViewModel<AppLayoutView> {
  private readonly connectivity: ConnectivityStore;
  private readonly modules: readonly AppModule[];
  private readonly shopping: ShoppingCountSource;

  constructor(connectivity: ConnectivityStore, modules: readonly AppModule[], shopping: ShoppingCountSource) {
    super([connectivity.state, shopping]);
    this.connectivity = connectivity;
    this.modules = modules;
    this.shopping = shopping;
  }

  protected createView(): AppLayoutView {
    const count = this.shopping.getState().items.length;
    return {
      appTitle: uk.app.title,
      offlineMessage: this.connectivity.state.getState().online ? null : uk.connectivity.offline,
      navAriaLabel: uk.nav.ariaLabel,
      navItems: buildNavItems([
        ...this.modules.flatMap((module): NavEntry[] => (module.nav ? [module.nav] : [])),
        settingsNavEntry,
      ]).map((item): AppLayoutView["navItems"][number] => ({
        ...item,
        count: item.path === SHOPPING_PATH && count > 0 ? count : null,
        ariaLabel: item.path === SHOPPING_PATH && count > 0 ? uk.nav.shoppingCount(count) : item.label,
      })),
    };
  }
}
