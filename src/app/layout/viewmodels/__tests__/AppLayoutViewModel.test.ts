import { List, ShoppingCart } from "lucide-react";
import { describe, expect, it } from "vitest";
import { createStore } from "zustand/vanilla";
import {
  BELONGING_SECTION_PATHS,
  BELONGINGS_START_PATH,
} from "../../../../modules/belongings/index.ts";
import { uk } from "../../../../shared/i18n/uk.ts";
import { createAppModules } from "../../../composition/appModules.ts";
import { createFakeAppStores } from "../../../composition/__tests__/fakeAppStores.ts";
import {
  CHEMICALS_PATH,
  GROCERIES_PATH,
  PHARMACY_PATH,
  SETTINGS_ACCOUNT_PATH,
  SETTINGS_HOUSEHOLD_PATH,
  SETTINGS_START_PATH,
  SHOPPING_PATH,
  START_PATH,
} from "../../../paths.ts";
import {
  TRIP_SECTION_LABELS,
  TRIP_SECTION_PATHS,
  TRIP_START_PATH,
} from "../../../../modules/trip/index.ts";
import { pageRouteId } from "../../../registry/pages.ts";
import type { AppModule, PageId } from "../../../registry/types.ts";
import type { NavItem, PageNav } from "../../types/nav.ts";
import { AppLayoutViewModel } from "../AppLayoutViewModel.ts";

const shoppingModule: AppModule = {
  id: "shopping",
  routes: [],
  nav: [
    { page: "stocks", path: SHOPPING_PATH, label: uk.nav.shopping, icon: ShoppingCart, order: 10 },
  ],
};

/** Як `useMatches()` на будь-якому екрані сторінки: корінь, макет, сторінка, екран. */
function matchesOn(page: PageId): { id: string }[] {
  return [{ id: "0" }, { id: "0-3" }, { id: pageRouteId(page) }, { id: "0-3-0-0" }];
}

function firstNavItem(vm: AppLayoutViewModel): NavItem | undefined {
  return vm.getSnapshot().nav.stocks?.groups[0]?.items[0];
}

function groupPaths(nav: PageNav | undefined): string[][] | undefined {
  return nav?.groups.map((group): string[] => group.items.map((item): string => item.path));
}

describe("AppLayoutViewModel", (): void => {
  it("меню сторінок: «Запаси», «Речі», «Валіза», «Налаштування» — на перший розділ", (): void => {
    const { stores } = createFakeAppStores();
    const vm = new AppLayoutViewModel(stores.connectivity, [shoppingModule], stores.shopping.state);
    const { menu, nav } = vm.getSnapshot();

    expect(menu.items.map(({ page, path, label }): unknown => ({ page, path, label }))).toEqual([
      { page: "stocks", path: START_PATH, label: uk.menu.stocks },
      { page: "belongings", path: BELONGINGS_START_PATH, label: uk.menu.belongings },
      { page: "trip", path: TRIP_START_PATH, label: uk.menu.trip },
      { page: "settings", path: SETTINGS_START_PATH, label: uk.menu.settings },
    ]);
    expect(nav.stocks?.pinned).toBeNull();
    expect(groupPaths(nav.stocks)).toEqual([[SHOPPING_PATH]]);
    expect(Object.keys(nav)).toEqual(["stocks"]);
  });

  it("розділи кожної сторінки — на її власній панелі", (): void => {
    const { stores } = createFakeAppStores();
    const vm = new AppLayoutViewModel(
      stores.connectivity,
      [
        shoppingModule,
        {
          id: "things",
          routes: [],
          nav: [{ page: "belongings", path: "/things", label: "Речі", icon: List, order: 0 }],
        },
      ],
      stores.shopping.state,
    );
    const { nav } = vm.getSnapshot();

    expect(groupPaths(nav.stocks)).toEqual([[SHOPPING_PATH]]);
    expect(groupPaths(nav.belongings)).toEqual([["/things"]]);
    expect(nav.trip).toBeUndefined();
    expect(vm.activeNavGroup("belongings", "/things")).toBe(0);
    expect(vm.activeNavGroup("stocks", "/things")).toBeNull();
  });

  it("справжній реєстр: «Запаси» без змін, «Речі» — шість розділів у двох групах, «Валіза» — «В дорогу» закріплений (Q-25)", (): void => {
    const { stores } = createFakeAppStores();
    const vm = new AppLayoutViewModel(
      stores.connectivity,
      createAppModules(stores),
      stores.shopping.state,
    );
    const { nav } = vm.getSnapshot();

    expect(nav.stocks?.paged).toBe(false);
    expect(groupPaths(nav.stocks)).toEqual([
      [SHOPPING_PATH, GROCERIES_PATH, CHEMICALS_PATH, PHARMACY_PATH],
    ]);
    expect(nav.belongings).toMatchObject({ pinned: null, paged: true });
    expect(
      nav.belongings?.groups.map((group): string[] =>
        group.items.map((item): string => item.label),
      ),
    ).toEqual([
      [
        uk.belongings.sections.clothes,
        uk.belongings.sections.hygiene,
        uk.belongings.sections.electronics,
        uk.belongings.sections.documents,
      ],
      [uk.belongings.sections.toys, uk.belongings.sections.otherBelongings],
    ]);
    expect(vm.activeNavGroup("belongings", BELONGING_SECTION_PATHS.toys)).toBe(1);
    expect(nav.settings).toMatchObject({ pinned: null, paged: false });
    expect(groupPaths(nav.settings)).toEqual([[SETTINGS_HOUSEHOLD_PATH, SETTINGS_ACCOUNT_PATH]]);
    expect(vm.activeNavGroup("settings", SETTINGS_ACCOUNT_PATH)).toBe(0);
    expect(nav.trip?.pinned?.path).toBe(TRIP_START_PATH);
    expect(nav.trip?.paged).toBe(true);
    expect(
      nav.trip?.groups.map((group): string[] => group.items.map((item): string => item.label)),
    ).toEqual([
      [TRIP_SECTION_LABELS.clothes, TRIP_SECTION_LABELS.hygiene, TRIP_SECTION_LABELS.pharmacy],
      [TRIP_SECTION_LABELS.electronics, TRIP_SECTION_LABELS.documents, TRIP_SECTION_LABELS.toys],
      [
        TRIP_SECTION_LABELS.otherBelongings,
        TRIP_SECTION_LABELS.chemicals,
        TRIP_SECTION_LABELS.groceries,
      ],
    ]);
    expect(vm.activeNavGroup("trip", TRIP_SECTION_PATHS.groceries)).toBe(2);
    expect(vm.activeNavGroup("trip", TRIP_START_PATH)).toBeNull();
  });

  it.each(["stocks", "belongings", "trip", "settings"] as const)(
    "сторінка %s активна за маршрутом-сторінкою і має свій заголовок у шапці",
    (page): void => {
      const { stores } = createFakeAppStores();
      const vm = new AppLayoutViewModel(stores.connectivity, [], stores.shopping.state);

      expect(vm.activePage(matchesOn(page))).toBe(page);
      expect(vm.pageTitle(page)).toBe(uk.menu[page]);
    },
  );

  it("поза сторінками меню активного пункту немає, заголовок — назва застосунку", (): void => {
    const { stores } = createFakeAppStores();
    const vm = new AppLayoutViewModel(stores.connectivity, [], stores.shopping.state);

    expect(vm.activePage([{ id: "0" }])).toBeNull();
    expect(vm.pageTitle(null)).toBe(uk.app.title);
  });

  it("показує текст офлайну, лише поки немає мережі", (): void => {
    const { stores, setOnline } = createFakeAppStores();
    const vm = new AppLayoutViewModel(stores.connectivity, [], stores.shopping.state);
    expect(vm.getSnapshot().offlineMessage).toBeNull();

    setOnline(false);
    expect(vm.getSnapshot().offlineMessage).toBe(uk.connectivity.offline);

    setOnline(true);
    expect(vm.getSnapshot().offlineMessage).toBeNull();
  });

  it("показує кількість покупок на іконці та ховає нуль", (): void => {
    const { stores } = createFakeAppStores();
    const shopping = createStore<{ items: readonly unknown[] }>()(
      (): { items: readonly unknown[] } => ({ items: [] }),
    );
    const vm = new AppLayoutViewModel(stores.connectivity, [shoppingModule], shopping);
    expect(firstNavItem(vm)?.count).toBeNull();
    shopping.setState({ items: [{}, {}] });
    expect(firstNavItem(vm)).toMatchObject({
      count: 2,
      ariaLabel: uk.nav.shoppingCount(2),
    });
    shopping.setState({ items: [] });
    expect(firstNavItem(vm)?.count).toBeNull();
  });
});
