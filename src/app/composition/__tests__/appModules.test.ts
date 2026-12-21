import { matchPath } from "react-router";
import { describe, expect, it } from "vitest";
import { BELONGINGS_START_PATH } from "../../../modules/belongings/index.ts";
import { MENU_ITEMS } from "../../layout/consts/menu.ts";
import { LOGIN_PATH, SETTINGS_PATH, SETTINGS_START_PATH, TRIP_PATH } from "../../paths.ts";
import { pageSections } from "../../registry/navigation.ts";
import { createAppModules } from "../appModules.ts";
import { createFakeAppStores } from "./fakeAppStores.ts";
import type { ModuleRoute, NavEntry } from "../../registry/types.ts";

// Помилки реєстру ловить цей тест, а не перевірки під час роботи застосунку (ADR-018).
describe("реєстр застосунку", (): void => {
  const appModules = createAppModules(createFakeAppStores().stores);
  const routes = appModules.flatMap((module): ModuleRoute[] => module.routes);
  const paths = routes.map((route): string => route.path);
  const sections = appModules.flatMap((module): readonly NavEntry[] => module.nav ?? []);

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
    for (const page of pageSections(appModules).values()) {
      expect(page.filter((section): boolean => section.pinned === true).length).toBeLessThanOrEqual(
        1,
      );
    }
  });

  it("нижня панель — на «Запасах», «Речах» і «Налаштуваннях», на «Валізі» поки немає", (): void => {
    expect([...pageSections(appModules).keys()].toSorted()).toEqual([
      "belongings",
      "settings",
      "stocks",
    ]);
  });

  it("пункт меню «Налаштування» й адреса /settings ведуть на перший розділ сторінки settings", (): void => {
    const settings = MENU_ITEMS.find((item): boolean => item.page === "settings");

    expect(settings?.path).toBe(SETTINGS_START_PATH);
    expect(pageSections(appModules).get("settings")?.[0]?.path).toBe(SETTINGS_START_PATH);
  });

  it("пункт меню «Речі» веде на перший розділ сторінки belongings", (): void => {
    const belongings = MENU_ITEMS.find((item): boolean => item.page === "belongings");

    expect(belongings?.path).toBe(BELONGINGS_START_PATH);
    expect(sections.find((section): boolean => section.path === belongings?.path)?.page).toBe(
      "belongings",
    );
  });

  it("пункт меню «Валіза» веде на екран учасника сторінки trip", (): void => {
    expect(routes).toContainEqual(
      expect.objectContaining({ path: TRIP_PATH, access: "member", page: "trip" }),
    );
  });
});
