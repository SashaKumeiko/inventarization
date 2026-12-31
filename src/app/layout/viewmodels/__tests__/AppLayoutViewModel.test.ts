import { BookOpen, Gem, List, ShoppingCart } from "lucide-react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";
// oxlint-disable-next-line no-restricted-imports -- Сирі документи каталогу для справжніх схем потребують Timestamp з Firestore.
import { Timestamp } from "firebase/firestore";
import { BELONGINGS_PATH, belongingSectionPath } from "../../../../modules/belongings/index.ts";
import { DEFAULT_SECTION_IDS } from "../../../../modules/catalog/index.ts";
import { uk } from "../../../../shared/i18n/uk.ts";
import { createAppModules } from "../../../composition/appModules.ts";
import type { AppStores } from "../../../composition/appStores.ts";
import { createFakeAppStores } from "../../../composition/__tests__/fakeAppStores.ts";
import {
  SETTINGS_ACCOUNT_PATH,
  SETTINGS_HOUSEHOLD_PATH,
  SETTINGS_SECTIONS_PATH,
  SETTINGS_START_PATH,
  SHOPPING_PATH,
  START_PATH,
} from "../../../paths.ts";
import { TRIP_START_PATH, tripSectionPath } from "../../../../modules/trip/index.ts";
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

function createVm(
  stores: Pick<AppStores, "connectivity" | "catalog"> & {
    shopping: { state: ConstructorParameters<typeof AppLayoutViewModel>[2] };
  },
  modules: readonly AppModule[],
): AppLayoutViewModel {
  return new AppLayoutViewModel(
    stores.connectivity,
    modules,
    stores.shopping.state,
    stores.catalog.state,
  );
}

/** Група активного розділу на панелі сторінки, як її питає `AppLayout`. */
function activeGroup(vm: AppLayoutViewModel, page: PageId, pathname: string): number | null {
  const nav = vm.getSnapshot().nav[page];
  if (nav === undefined) {
    throw new Error("Панелі сторінки немає");
  }
  return vm.activeNavGroup(nav, pathname);
}

const stamp = { updatedAt: Timestamp.fromDate(new Date("2026-12-31T10:00:00Z")), updatedBy: "u1" };

/** Id власних розділів — автоматичні id Firestore. */
const OWN_BELONGINGS = "Books000000000000000";
const OWN_STOCKS = "Garden00000000000000";

const ownSection = (page: string, name: string, order: number): Record<string, unknown> => ({
  page,
  name,
  icon: "book-open",
  order,
  ...stamp,
});

describe("AppLayoutViewModel", (): void => {
  it("меню сторінок: «Запаси», «Речі», «Валіза», «Налаштування» — на перший розділ чи адресу «Речей»", (): void => {
    const { stores } = createFakeAppStores();
    const vm = createVm(stores, [shoppingModule]);
    const { menu, nav } = vm.getSnapshot();

    expect(menu.items.map(({ page, path, label }): unknown => ({ page, path, label }))).toEqual([
      { page: "stocks", path: START_PATH, label: uk.menu.stocks },
      { page: "belongings", path: BELONGINGS_PATH, label: uk.menu.belongings },
      { page: "trip", path: TRIP_START_PATH, label: uk.menu.trip },
      { page: "settings", path: SETTINGS_START_PATH, label: uk.menu.settings },
    ]);
    expect(nav.stocks?.pinned).toBeNull();
    expect(groupPaths(nav.stocks)).toEqual([[SHOPPING_PATH]]);
    expect(Object.keys(nav)).toEqual(["stocks"]);
  });

  it("розділи кожної сторінки — на її власній панелі", (): void => {
    const { stores } = createFakeAppStores();
    const vm = createVm(stores, [
      shoppingModule,
      {
        id: "things",
        routes: [],
        nav: [{ page: "belongings", path: "/things", label: "Речі", icon: List, order: 0 }],
      },
    ]);
    const { nav } = vm.getSnapshot();

    expect(groupPaths(nav.stocks)).toEqual([[SHOPPING_PATH]]);
    expect(groupPaths(nav.belongings)).toEqual([["/things"]]);
    expect(nav.trip).toBeUndefined();
    expect(activeGroup(vm, "belongings", "/things")).toBe(0);
    expect(activeGroup(vm, "stocks", "/things")).toBeNull();
  });

  it("справжній реєстр: «Запаси» без змін, «Речі» — шість розділів у двох групах, «Валіза» — «В дорогу» закріплений, далі «Речі» й «Запаси» (REQ-TRIP-03)", (): void => {
    const { stores } = createFakeAppStores();
    const vm = createVm(stores, createAppModules(stores));
    const { nav } = vm.getSnapshot();

    expect(nav.stocks?.paged).toBe(false);
    expect(groupPaths(nav.stocks)).toEqual([
      [SHOPPING_PATH, "/stocks/groceries", "/stocks/chemicals", "/stocks/pharmacy"],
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
    expect(activeGroup(vm, "belongings", belongingSectionPath("toys"))).toBe(1);
    expect(nav.settings).toMatchObject({ pinned: null, paged: false });
    expect(groupPaths(nav.settings)).toEqual([
      [SETTINGS_SECTIONS_PATH, SETTINGS_HOUSEHOLD_PATH, SETTINGS_ACCOUNT_PATH],
    ]);
    // Вибір «Речі» в адресі лишає розділ активним.
    expect(activeGroup(vm, "settings", `${SETTINGS_SECTIONS_PATH}/belongings`)).toBe(0);
    expect(activeGroup(vm, "settings", SETTINGS_ACCOUNT_PATH)).toBe(0);
    expect(nav.trip?.pinned?.path).toBe(TRIP_START_PATH);
    expect(nav.trip?.paged).toBe(true);
    expect(
      nav.trip?.groups.map((group): string[] => group.items.map((item): string => item.label)),
    ).toEqual([
      ["Одяг і взуття", "Гігієна", "Техніка"],
      ["Документи", "Іграшки", "Інші речі"],
      ["Продукти", "Хімія", "Аптечка"],
    ]);
    expect(activeGroup(vm, "trip", tripSectionPath("groceries"))).toBe(2);
    expect(activeGroup(vm, "trip", TRIP_START_PATH)).toBeNull();
  });

  it.each(["stocks", "belongings", "trip", "settings"] as const)(
    "сторінка %s активна за маршрутом-сторінкою і має свій заголовок у шапці",
    (page): void => {
      const { stores } = createFakeAppStores();
      const vm = createVm(stores, []);

      expect(vm.activePage(matchesOn(page))).toBe(page);
      expect(vm.pageTitle(page)).toBe(uk.menu[page]);
    },
  );

  it("поза сторінками меню активного пункту немає, заголовок — назва застосунку", (): void => {
    const { stores } = createFakeAppStores();
    const vm = createVm(stores, []);

    expect(vm.activePage([{ id: "0" }])).toBeNull();
    expect(vm.pageTitle(null)).toBe(uk.app.title);
  });

  it("показує текст офлайну, лише поки немає мережі", (): void => {
    const { stores, setOnline } = createFakeAppStores();
    const vm = createVm(stores, []);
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
    const vm = createVm({ ...stores, shopping: { state: shopping } }, [shoppingModule]);
    expect(firstNavItem(vm)?.count).toBeNull();
    shopping.setState({ items: [{}, {}] });
    expect(firstNavItem(vm)).toMatchObject({
      count: 2,
      ariaLabel: uk.nav.shoppingCount(2),
    });
    shopping.setState({ items: [] });
    expect(firstNavItem(vm)?.count).toBeNull();
  });

  describe("панель слідує за каталогом (ADR-039)", (): void => {
    let fake: ReturnType<typeof createFakeAppStores>;
    let vm: AppLayoutViewModel;
    const labels = (page: PageId): string[][] | undefined =>
      vm
        .getSnapshot()
        .nav[page]?.groups.map((group): string[] => group.items.map((item): string => item.label));

    beforeEach((): void => {
      fake = createFakeAppStores();
      vm = createVm(fake.stores, createAppModules(fake.stores));
    });

    it("«Речі»: власний, перейменований, переміщений і прихований розділ видно без нового viewmodel", (): void => {
      const onChange = vi.fn<() => void>();
      const unsubscribe = vm.subscribe(onChange);

      fake.notifyCatalog({
        [OWN_BELONGINGS]: ownSection("belongings", "Книжки", 0.5),
        clothes: { name: "Гардероб", icon: "gem", ...stamp },
        documents: { hidden: true, ...stamp },
        toys: { order: -1, ...stamp },
      });
      unsubscribe();

      expect(onChange).toHaveBeenCalled();
      expect(labels("belongings")).toEqual([
        ["Іграшки", "Гардероб", "Книжки", "Гігієна"],
        ["Техніка", "Інші речі"],
      ]);
      const items = vm.getSnapshot().nav.belongings?.groups[0]?.items ?? [];
      expect(items[1]?.icon).toBe(Gem);
      expect(items[2]).toMatchObject({
        path: belongingSectionPath(OWN_BELONGINGS),
        icon: BookOpen,
      });
      expect(activeGroup(vm, "belongings", belongingSectionPath("electronics"))).toBe(1);
      expect(activeGroup(vm, "belongings", belongingSectionPath("documents"))).toBeNull();
    });

    it("«Запаси»: «Покупки» завжди перші, решта, зокрема власний розділ, — з каталогу", (): void => {
      fake.notifyCatalog({
        [OWN_STOCKS]: ownSection("stocks", "Дача", -5),
        pharmacy: { name: "Ліки", order: -10, ...stamp },
        chemicals: { hidden: true, ...stamp },
      });

      expect(labels("stocks")).toEqual([[uk.nav.shopping, "Ліки", "Дача", uk.nav.groceries]]);
      expect(firstNavItem(vm)?.path).toBe(SHOPPING_PATH);
    });

    it("однаковий `order` запасів — у порядку каталогу, а не реєстрації модулів", (): void => {
      fake.notifyCatalog({
        pharmacy: { order: 0, ...stamp },
        chemicals: { order: 0, ...stamp },
      });

      expect(labels("stocks")).toEqual([
        [uk.nav.shopping, uk.nav.chemicals, uk.nav.groceries, uk.nav.pharmacy],
      ]);
    });

    it("«Валіза»: видимі розділи «Речей», потім «Запасів» — зі змінами каталогу; «В дорогу» закріплений", (): void => {
      const { settings } = vm.getSnapshot().nav;

      fake.notifyCatalog({
        [OWN_STOCKS]: ownSection("stocks", "Дача", -5),
        [OWN_BELONGINGS]: ownSection("belongings", "Книжки", 0.5),
        clothes: { name: "Гардероб", ...stamp },
        hygiene: { hidden: true, ...stamp },
        chemicals: { hidden: true, ...stamp },
      });

      expect(vm.getSnapshot().nav.trip?.pinned?.path).toBe(TRIP_START_PATH);
      expect(labels("trip")).toEqual([
        ["Гардероб", "Книжки", "Техніка"],
        ["Документи", "Іграшки", "Інші речі"],
        ["Дача", "Продукти", "Аптечка"],
      ]);
      expect(vm.getSnapshot().nav.trip?.groups[2]?.items[0]).toMatchObject({
        path: tripSectionPath(OWN_STOCKS),
        icon: BookOpen,
      });
      expect(vm.getSnapshot().nav.settings).toEqual(settings);
    });

    it("усі розділи «Речей» приховано — панелі на сторінці немає, решта на місці", (): void => {
      const hidden = { hidden: true, ...stamp };
      fake.notifyCatalog(
        Object.fromEntries(
          DEFAULT_SECTION_IDS.belongings.map((id): [string, unknown] => [id, hidden]),
        ),
      );

      expect(vm.getSnapshot().nav.belongings).toBeUndefined();
      expect(vm.getSnapshot().nav.stocks).toBeDefined();

      fake.notifyCatalog({});
      expect(labels("belongings")).toHaveLength(2);
    });
  });
});
