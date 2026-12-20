import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import type { ConnectivityStore } from "../../connectivity/index.ts";
import { SHOPPING_PATH } from "../../paths.ts";
import { buildNavItems, groupSections } from "../../registry/navigation.ts";
import { findPage, hasBottomNav } from "../../registry/pages.ts";
import type { AppModule, NavEntry, PageId, SectionGroups } from "../../registry/types.ts";
import { MENU_ITEMS } from "../consts/menu.ts";
import type { MenuItem } from "../types/menu.ts";
import type { NavGroup, NavItem } from "../types/nav.ts";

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
  nav: {
    ariaLabel: string;
    previousLabel: string;
    nextLabel: string;
    /** Закріплений розділ: стоїть першим і не гортається (ADR-031). */
    pinned: NavItem | null;
    /** Групи решти розділів, які гортають стрілки й свайп; на «Запасах» — одна. */
    groups: readonly NavGroup[];
    /**
     * Груп більше однієї: панель має поля під стрілки по обидва боки, поки відкрита сторінка.
     * Інакше полів і стрілок немає, пункти на всю ширину (ADR-031).
     */
    paged: boolean;
  };
}

interface ShoppingCountSource extends ViewSource {
  getState: () => { items: readonly unknown[] };
}

/**
 * Макет екранів учасника: шапка з бургером, бічне меню сторінок і нижня панель з розділами
 * модулів на сторінці «Запаси». Розділи панелі не змінюються за життя viewmodel, тож групи
 * рахуються один раз у конструкторі, а методи над ними — чисті (ADR-028, ADR-031).
 */
export class AppLayoutViewModel extends ViewModel<AppLayoutView> {
  private readonly connectivity: ConnectivityStore;
  /** Закріплений розділ і групи решти розділів нижньої панелі. */
  private readonly sectionGroups: SectionGroups;
  private readonly shopping: ShoppingCountSource;

  constructor(
    connectivity: ConnectivityStore,
    modules: readonly AppModule[],
    shopping: ShoppingCountSource,
  ) {
    super([connectivity.state, shopping]);
    this.connectivity = connectivity;
    this.sectionGroups = groupSections(
      buildNavItems(modules.flatMap((module): NavEntry[] => (module.nav ? [module.nav] : []))),
    );
    this.shopping = shopping;
  }

  protected createView(): AppLayoutView {
    const count = this.shopping.getState().items.length;
    const { pinned, groups } = this.sectionGroups;
    return {
      appTitle: uk.app.title,
      offlineMessage: this.connectivity.state.getState().online ? null : uk.connectivity.offline,
      menu: {
        ariaLabel: uk.menu.ariaLabel,
        openLabel: uk.menu.open,
        closeLabel: uk.menu.close,
        items: MENU_ITEMS,
      },
      nav: {
        ariaLabel: uk.nav.ariaLabel,
        previousLabel: uk.nav.previous,
        nextLabel: uk.nav.next,
        pinned: pinned === null ? null : this.toNavItem(pinned, count),
        groups: groups.map((group, index): NavGroup => ({
          items: group.map((section): NavItem => this.toNavItem(section, count)),
          hasPrevious: index > 0,
          hasNext: index < groups.length - 1,
        })),
        paged: groups.length > 1,
      },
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

  /**
   * Номер групи з активним розділом за адресою з `useLocation()` (ADR-028, ADR-031): панель
   * показує її під час відкриття сторінки й після переходу, щоб активний розділ не був схований.
   * Розділ активний на своїй адресі й вкладених (`/chemicals/:itemId`), як `NavLink`. `null` —
   * активний закріплений розділ (його видно завжди) або екран поза розділами панелі.
   */
  activeNavGroup(pathname: string): number | null {
    const index = this.sectionGroups.groups.findIndex((group): boolean =>
      group.some(
        (section): boolean => pathname === section.path || pathname.startsWith(`${section.path}/`),
      ),
    );
    return index === -1 ? null : index;
  }

  /** Розділ з лічильником кошика: лише на «Покупках» і лише коли кошик не порожній. */
  private toNavItem(section: NavEntry, shoppingCount: number): NavItem {
    const counted = section.path === SHOPPING_PATH && shoppingCount > 0;
    return {
      ...section,
      count: counted ? shoppingCount : null,
      ariaLabel: counted ? uk.nav.shoppingCount(shoppingCount) : section.label,
    };
  }
}
