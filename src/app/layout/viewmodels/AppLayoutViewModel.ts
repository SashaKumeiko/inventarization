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
 * поточної сторінки. Розділи панелей не змінюються за життя viewmodel, тож групи кожної сторінки
 * рахуються один раз у конструкторі, а методи над ними — чисті (ADR-028, ADR-031, ADR-033).
 */
export class AppLayoutViewModel extends ViewModel<AppLayoutView> {
  private readonly connectivity: ConnectivityStore;
  /** Закріплений розділ і групи решти розділів нижньої панелі кожної сторінки з розділами. */
  private readonly sectionGroups: ReadonlyMap<PageId, SectionGroups>;
  private readonly shopping: ShoppingCountSource;

  constructor(
    connectivity: ConnectivityStore,
    modules: readonly AppModule[],
    shopping: ShoppingCountSource,
  ) {
    super([connectivity.state, shopping]);
    this.connectivity = connectivity;
    this.sectionGroups = new Map(
      [...pageSections(modules)].map(([page, sections]): [PageId, SectionGroups] => [
        page,
        groupSections(sections),
      ]),
    );
    this.shopping = shopping;
  }

  protected createView(): AppLayoutView {
    const count = this.shopping.getState().items.length;
    const nav: Partial<Record<PageId, PageNav>> = {};
    for (const [page, groups] of this.sectionGroups) {
      nav[page] = this.pageNav(groups, count);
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
   * Номер групи панелі сторінки `page` з активним розділом за адресою з `useLocation()` (ADR-028, ADR-031): панель
   * показує її під час відкриття сторінки й після переходу, щоб активний розділ не був схований.
   * Розділ активний на своїй адресі й вкладених (`/chemicals/:itemId`), як `NavLink`. `null` —
   * активний закріплений розділ (його видно завжди) або екран поза розділами панелі.
   */
  activeNavGroup(page: PageId, pathname: string): number | null {
    const index = (this.sectionGroups.get(page)?.groups ?? []).findIndex((group): boolean =>
      group.some(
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
