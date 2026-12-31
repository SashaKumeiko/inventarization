import { matchPath } from "react-router";
import { describe, expect, it } from "vitest";
import { BELONGINGS_PATH } from "../../../modules/belongings/index.ts";
import { TRIP_ROUTE, TRIP_START_PATH } from "../../../modules/trip/index.ts";
import { MENU_ITEMS } from "../../layout/consts/menu.ts";
import { LOGIN_PATH, SETTINGS_PATH, SETTINGS_START_PATH } from "../../paths.ts";
import { pageSections } from "../../registry/navigation.ts";
import { createAppModules } from "../appModules.ts";
import { createFakeAppStores } from "./fakeAppStores.ts";
import type { ModuleRoute, NavEntry } from "../../registry/types.ts";

/** Те, що видно на панелі. */
const shown = ({ label, icon }: NavEntry): Pick<NavEntry, "label" | "icon"> => ({ label, icon });

// Помилки реєстру ловить цей тест, а не перевірки під час роботи застосунку (ADR-018).
describe("реєстр застосунку", (): void => {
  const { stores } = createFakeAppStores();
  const appModules = createAppModules(stores);
  const routes = appModules.flatMap((module): ModuleRoute[] => module.routes);
  const paths = routes.map((route): string => route.path);
  const pages = pageSections(appModules, stores.catalog.state.getState().sections);
  const sections = [...pages.values()].flat();

  it("адреси модулів унікальні й не займають / та адрес оболонки", (): void => {
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).not.toContain("/");
    expect(paths).not.toContain(SETTINGS_PATH);
  });

  it("екран входу — публічний маршрут: туди захист маршрутів веде гостя", (): void => {
    expect(routes).toContainEqual(expect.objectContaining({ path: LOGIN_PATH, access: "public" }));
  });

  it("кожен розділ веде на екран учасника своєї сторінки", (): void => {
    // Адреса розділу може підходити під маршрут з параметром (`/belongings/:section?`).
    const withoutScreen = sections.filter(
      (section): boolean =>
        !routes.some(
          (route): boolean =>
            route.access === "member" &&
            route.page === section.page &&
            matchPath(route.path, section.path) !== null,
        ),
    );

    expect(withoutScreen).toEqual([]);
  });

  it("адреси розділів унікальні", (): void => {
    const navPaths = sections.map((section): string => section.path);

    expect(new Set(navPaths).size).toBe(navPaths.length);
  });

  it("закріплений розділ на нижній панелі сторінки — не більше одного (ADR-031)", (): void => {
    for (const page of pages.values()) {
      expect(page.filter((section): boolean => section.pinned === true).length).toBeLessThanOrEqual(
        1,
      );
    }
  });

  it("нижня панель — на кожній сторінці", (): void => {
    expect([...pages.keys()].toSorted()).toEqual(["belongings", "settings", "stocks", "trip"]);
  });

  it("розділи «Валізи»: «В дорогу» закріплений першим, далі — розділи «Речей», потім «Запасів» (REQ-TRIP-03)", (): void => {
    const [road, ...trip] = pages.get("trip") ?? [];

    expect(road).toMatchObject({ path: TRIP_START_PATH, pinned: true });
    expect(trip.filter((section): boolean => section.pinned === true)).toEqual([]);
    // Ті самі назви, іконки й порядок, що на панелях «Речей» і «Запасів» (без «Покупок»).
    expect(trip.map(shown)).toEqual(
      [...(pages.get("belongings") ?? []), ...(pages.get("stocks") ?? []).slice(1)].map(shown),
    );
  });

  it("пункт меню «Налаштування» й адреса /settings ведуть на перший розділ сторінки settings", (): void => {
    const settings = MENU_ITEMS.find((item): boolean => item.page === "settings");

    expect(settings?.path).toBe(SETTINGS_START_PATH);
    expect(pages.get("settings")?.[0]?.path).toBe(SETTINGS_START_PATH);
    expect(pages.get("settings")?.map(({ label }): string => label)).toEqual([
      "Розділи",
      "Домогосподарство",
      "Акаунт",
    ]);
  });

  it("пункт меню «Речі» веде на екран сторінки belongings: він сам обирає перший видимий розділ", (): void => {
    const belongings = MENU_ITEMS.find((item): boolean => item.page === "belongings");

    expect(belongings?.path).toBe(BELONGINGS_PATH);
    expect(
      routes.find((route): boolean => matchPath(route.path, BELONGINGS_PATH) !== null),
    ).toMatchObject({ access: "member", page: "belongings" });
  });

  it("пункт меню «Валіза» веде на закріплений розділ «В дорогу» сторінки trip", (): void => {
    const trip = MENU_ITEMS.find((item): boolean => item.page === "trip");

    expect(trip?.path).toBe(TRIP_START_PATH);
    expect(pages.get("trip")?.[0]?.path).toBe(TRIP_START_PATH);
    expect(routes).toContainEqual(
      expect.objectContaining({ path: TRIP_ROUTE, access: "member", page: "trip" }),
    );
  });
});
