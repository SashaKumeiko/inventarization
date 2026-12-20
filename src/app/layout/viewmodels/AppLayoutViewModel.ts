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

/** Розділ нижньої панелі з лічильником на іконці (лише «Покупки»). */
export type NavItem = NavEntry & { count: number | null; ariaLabel: string };

/** Група розділів, яку панель показує одночасно, і чи є групи ліворуч і праворуч. */
export interface NavGroup {
  items: readonly NavItem[];
  hasPrevious: boolean;
  hasNext: boolean;
}

/** Найбільше розділів на нижній панелі одночасно, разом із закріпленим (REQ-UX-12). */
const NAV_SLOTS = 4;

/** Закріплений розділ і групи решти розділів панелі. */
interface SectionGroups {
  pinned: NavEntry | null;
  groups: readonly (readonly NavEntry[])[];
}

/** Закріплений розділ і групи решти: по `NAV_SLOTS` разом із закріпленим (REQ-UX-12). */
function groupSections(sections: readonly NavEntry[]): SectionGroups {
  const [first, ...rest] = sections;
  const pinned = first?.pinned === true ? first : null;
  const paged = pinned ? rest : sections;
  const size = pinned ? NAV_SLOTS - 1 : NAV_SLOTS;
  return {
    pinned,
    groups: Array.from({ length: Math.ceil(paged.length / size) }, (_, index): NavEntry[] =>
      paged.slice(index * size, (index + 1) * size),
    ),
  };
}

/** Розділ з лічильником кошика: лише на «Покупках» і лише коли кошик не порожній. */
function toNavItem(section: NavEntry, shoppingCount: number): NavItem {
  const counted = section.path === SHOPPING_PATH && shoppingCount > 0;
  return {
    ...section,
    count: counted ? shoppingCount : null,
    ariaLabel: counted ? uk.nav.shoppingCount(shoppingCount) : section.label,
  };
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
        pinned: pinned === null ? null : toNavItem(pinned, count),
        groups: groups.map((group, index): NavGroup => ({
          items: group.map((section): NavItem => toNavItem(section, count)),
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
}
