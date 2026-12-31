import type { CatalogStore } from "../../../modules/catalog/index.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import type { ConnectivityStore } from "../../connectivity/index.ts";
import { SHOPPING_PATH } from "../../paths.ts";
import { groupSections, pageSections } from "../../registry/navigation.ts";
import { findPage } from "../../registry/pages.ts";
import type { AppModule, NavEntry, PageId, SectionGroups } from "../../registry/types.ts";
import { MENU_ITEMS } from "../consts/menu.ts";
import type { MenuItem } from "../types/menu.ts";
import type { NavGroup, NavItem, PageNav } from "../types/nav.ts";

export interface AppLayoutView {
  /** Текст індикатора офлайну; `null` — мережа є. */
  offlineMessage: string | null;
  menu: {
    ariaLabel: string;
    openLabel: string;
    closeLabel: string;
    /** Пункти в порядку сторінок (ADR-030). */
    items: readonly MenuItem[];
  };
  /** Нижня панель кожної сторінки з розділами; сторінки без розділів тут немає (ADR-033). */
  nav: Partial<Record<PageId, PageNav>>;
}

interface ShoppingCountSource extends ViewSource {
  getState: () => { items: readonly unknown[] };
}

/**
 * Макет екранів учасника: шапка з бургером, бічне меню сторінок і нижня панель з розділами
 * поточної сторінки. Розділи панелей залежать від каталогу, тож групи рахує кожен знімок, а методи
 * беруть панель аргументом (ADR-028, ADR-031, ADR-033, ADR-039).
 */
export class AppLayoutViewModel extends ViewModel<AppLayoutView> {
  private readonly connectivity: ConnectivityStore;
  private readonly modules: readonly AppModule[];
  private readonly shopping: ShoppingCountSource;
  private readonly catalog: CatalogStore["state"];

  constructor(
    connectivity: ConnectivityStore,
    modules: readonly AppModule[],
    shopping: ShoppingCountSource,
    catalog: CatalogStore["state"],
  ) {
    super([connectivity.state, shopping, catalog]);
    this.connectivity = connectivity;
    this.modules = modules;
    this.shopping = shopping;
    this.catalog = catalog;
  }

  protected createView(): AppLayoutView {
    const count = this.shopping.getState().items.length;
    const nav: Partial<Record<PageId, PageNav>> = {};
    for (const [page, sections] of pageSections(this.modules, this.catalog.getState().sections)) {
      nav[page] = this.pageNav(groupSections(sections), count);
    }
    return {
      offlineMessage: this.connectivity.state.getState().online ? null : uk.connectivity.offline,
      menu: {
        ariaLabel: uk.menu.ariaLabel,
        openLabel: uk.menu.open,
        closeLabel: uk.menu.close,
        items: MENU_ITEMS,
      },
      nav,
    };
  }

  /**
   * Активна сторінка меню за поточними маршрутами з `useMatches()` (ADR-028, ADR-030): «Запаси»
   * активні на будь-якому екрані запасів, а не лише на адресі пункту.
   */
  activePage(matches: readonly { id: string }[]): PageId | null {
    return findPage(matches);
  }

  /** Назва активної сторінки для шапки; поза сторінками меню — назва застосунку. */
  pageTitle(page: PageId | null): string {
    return page === null ? uk.app.title : uk.menu[page];
  }

  /**
   * Номер групи панелі `nav` з активним розділом за адресою з `useLocation()` (ADR-028, ADR-031):
   * панель показує її під час відкриття сторінки, після переходу й коли розділ опинився в іншій
   * групі, щоб активний розділ не був схований. Панель — аргумент, а не стан viewmodel: React
   * Compiler повторює виклик у рендері лише з новими аргументами. Розділ активний на своїй адресі й
   * вкладених (`/chemicals/:itemId`), як `NavLink`. `null` — активний закріплений розділ (його
   * видно завжди) або екран поза розділами панелі.
   */
  activeNavGroup({ groups }: PageNav, pathname: string): number | null {
    const index = groups.findIndex(({ items }): boolean =>
      items.some(
        (section): boolean => pathname === section.path || pathname.startsWith(`${section.path}/`),
      ),
    );
    return index === -1 ? null : index;
  }

  private pageNav({ pinned, groups }: SectionGroups, count: number): PageNav {
    return {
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
    };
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
