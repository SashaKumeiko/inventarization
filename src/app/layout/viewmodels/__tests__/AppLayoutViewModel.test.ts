import { ShoppingCart } from "lucide-react";
import { describe, expect, it } from "vitest";
import { createStore } from "zustand/vanilla";
import { uk } from "../../../../shared/i18n/uk.ts";
import { createFakeAppStores } from "../../../composition/__tests__/fakeAppStores.ts";
import { SETTINGS_PATH, SHOPPING_PATH, START_PATH, TRIP_PATH } from "../../../paths.ts";
import { pageRouteId } from "../../../registry/pages.ts";
import type { NavItem } from "../../types/nav.ts";
import { AppLayoutViewModel } from "../AppLayoutViewModel.ts";

function firstNavItem(vm: AppLayoutViewModel): NavItem | undefined {
  return vm.getSnapshot().nav.groups[0]?.items[0];
}

describe("AppLayoutViewModel", (): void => {
  it("меню сторінок: «Запаси» ведуть на стартовий екран, налаштування — пункт меню, а не панелі", (): void => {
    const { stores } = createFakeAppStores();
    const vm = new AppLayoutViewModel(
      stores.connectivity,
      [
        {
          id: "shopping",
          routes: [],
          nav: { path: SHOPPING_PATH, label: uk.nav.shopping, icon: ShoppingCart, order: 10 },
        },
      ],
      stores.shopping.state,
    );
    const { menu, nav } = vm.getSnapshot();

    expect(menu.items.map(({ page, path, label }): unknown => ({ page, path, label }))).toEqual([
      { page: "stocks", path: START_PATH, label: uk.menu.stocks },
      { page: "trip", path: TRIP_PATH, label: uk.menu.trip },
      { page: "settings", path: SETTINGS_PATH, label: uk.menu.settings },
    ]);
    expect(nav.pinned).toBeNull();
    expect(
      nav.groups.map((group): string[] => group.items.map((item): string => item.path)),
    ).toEqual([[SHOPPING_PATH]]);
  });

  it.each([
    { page: "stocks", bottomNav: true },
    { page: "trip", bottomNav: false },
    { page: "settings", bottomNav: false },
  ] as const)(
    "сторінка $page активна за маршрутом-сторінкою; нижня панель: $bottomNav",
    ({ page, bottomNav }): void => {
      const { stores } = createFakeAppStores();
      const vm = new AppLayoutViewModel(stores.connectivity, [], stores.shopping.state);
      // Як `useMatches()` на будь-якому екрані сторінки: корінь, макет, сторінка, екран.
      const matches = [{ id: "0" }, { id: "0-3" }, { id: pageRouteId(page) }, { id: "0-3-0-0" }];

      expect(vm.activePage(matches)).toBe(page);
      expect(vm.hasBottomNav(matches)).toBe(bottomNav);
    },
  );

  it("поза сторінками меню активного пункту й нижньої панелі немає", (): void => {
    const { stores } = createFakeAppStores();
    const vm = new AppLayoutViewModel(stores.connectivity, [], stores.shopping.state);

    expect(vm.activePage([{ id: "0" }])).toBeNull();
    expect(vm.hasBottomNav([{ id: "0" }])).toBe(false);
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
    const vm = new AppLayoutViewModel(
      stores.connectivity,
      [
        {
          id: "shopping",
          routes: [],
          nav: { path: SHOPPING_PATH, label: uk.nav.shopping, icon: ShoppingCart, order: 10 },
        },
      ],
      shopping,
    );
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
