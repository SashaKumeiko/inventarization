import { Luggage, Package, SlidersHorizontal, type LucideIcon } from "lucide-react";
import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import type { ConnectivityStore } from "../../connectivity/index.ts";
import { SETTINGS_PATH, SHOPPING_PATH, START_PATH, TRIP_PATH } from "../../paths.ts";
import { buildNavItems } from "../../registry/navigation.ts";
import { PAGE_IDS, findPage, hasBottomNav } from "../../registry/pages.ts";
import type { AppModule, NavEntry, PageId } from "../../registry/types.ts";

/** Пункт бічного меню: сторінка й адреса, на яку він веде. */
interface MenuItem {
  page: PageId;
  path: string;
  label: string;
  icon: LucideIcon;
}

export interface AppLayoutView {
  appTitle: string;
  /** Текст індикатора офлайну; `null` — мережа є. */
  offlineMessage: string | null;
  menu: {
    ariaLabel: string;
    openLabel: string;
    closeLabel: string;
    /** Пункти в порядку сторінок (ADR-030). */
    items: readonly MenuItem[];
  };
  navAriaLabel: string;
  navItems: readonly (NavEntry & { count: number | null; ariaLabel: string })[];
}

interface ShoppingCountSource extends ViewSource {
  getState: () => { items: readonly unknown[] };
}

/**
 * Пункт меню на кожну сторінку: `Record` не компілюється без сторінки чи з зайвою, порядок — з
 * `PAGE_IDS`. «Запаси» відкривають стартовий екран — список покупок (ADR-018).
 */
const MENU_ENTRIES: Record<PageId, Omit<MenuItem, "page">> = {
  stocks: { path: START_PATH, label: uk.menu.stocks, icon: Package },
  trip: { path: TRIP_PATH, label: uk.menu.trip, icon: Luggage },
  settings: { path: SETTINGS_PATH, label: uk.menu.settings, icon: SlidersHorizontal },
};

const MENU_ITEMS: readonly MenuItem[] = PAGE_IDS.map((page): MenuItem => ({
  page,
  ...MENU_ENTRIES[page],
}));

/**
 * Макет екранів учасника: шапка з бургером, бічне меню сторінок і нижня панель з пунктами
 * модулів на сторінці «Запаси».
 */
export class AppLayoutViewModel extends ViewModel<AppLayoutView> {
  private readonly connectivity: ConnectivityStore;
  private readonly modules: readonly AppModule[];
  private readonly shopping: ShoppingCountSource;

  constructor(
    connectivity: ConnectivityStore,
    modules: readonly AppModule[],
    shopping: ShoppingCountSource,
  ) {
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
      menu: {
        ariaLabel: uk.menu.ariaLabel,
        openLabel: uk.menu.open,
        closeLabel: uk.menu.close,
        items: MENU_ITEMS,
      },
      navAriaLabel: uk.nav.ariaLabel,
      navItems: buildNavItems(
        this.modules.flatMap((module): NavEntry[] => (module.nav ? [module.nav] : [])),
      ).map((item): AppLayoutView["navItems"][number] => ({
        ...item,
        count: item.path === SHOPPING_PATH && count > 0 ? count : null,
        ariaLabel:
          item.path === SHOPPING_PATH && count > 0 ? uk.nav.shoppingCount(count) : item.label,
      })),
    };
  }

  /**
   * Активна сторінка меню за поточними маршрутами з `useMatches()` (ADR-028, ADR-030): «Запаси»
   * активні на будь-якому екрані запасів, а не лише на адресі пункту.
   */
  activePage(matches: readonly { id: string }[]): PageId | null {
    return findPage(matches);
  }

  /** Нижня панель — лише на сторінці «Запаси». */
  hasBottomNav(matches: readonly { id: string }[]): boolean {
    return hasBottomNav(matches);
  }
}
