import { ShoppingCart } from "lucide-react";
import { describe, expect, it } from "vitest";
import { createStore } from "zustand/vanilla";
import { uk } from "../../../../shared/i18n/uk.ts";
import { createFakeAppStores } from "../../../composition/__tests__/fakeAppStores.ts";
import { SETTINGS_PATH, SHOPPING_PATH } from "../../../paths.ts";
import { AppLayoutViewModel } from "../AppLayoutViewModel.ts";

describe("AppLayoutViewModel", (): void => {
  it("показує налаштування в шапці окремо від нижньої навігації", (): void => {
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
    expect(vm.getSnapshot().settingsLink).toEqual({ path: SETTINGS_PATH, label: uk.nav.settings });
    expect(vm.getSnapshot().navItems.map((item): string => item.path)).toEqual([SHOPPING_PATH]);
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
    expect(vm.getSnapshot().navItems[0]?.count).toBeNull();
    shopping.setState({ items: [{}, {}] });
    expect(vm.getSnapshot().navItems[0]).toMatchObject({
      count: 2,
      ariaLabel: uk.nav.shoppingCount(2),
    });
    shopping.setState({ items: [] });
    expect(vm.getSnapshot().navItems[0]?.count).toBeNull();
  });
});
