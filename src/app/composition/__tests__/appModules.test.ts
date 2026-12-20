import { describe, expect, it } from "vitest";
import { LOGIN_PATH, SETTINGS_PATH, TRIP_PATH } from "../../paths.ts";
import { createAppModules } from "../appModules.ts";
import { createFakeAppStores } from "./fakeAppStores.ts";
import type { ModuleRoute } from "../../registry/types.ts";

// Помилки реєстру ловить цей тест, а не перевірки під час роботи застосунку (ADR-018).
describe("реєстр застосунку", (): void => {
  const appModules = createAppModules(createFakeAppStores().stores);
  const routes = appModules.flatMap((module): ModuleRoute[] => module.routes);
  const paths = routes.map((route): string => route.path);

  it("адреси модулів унікальні й не займають / та адрес оболонки", (): void => {
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).not.toContain("/");
    expect(paths).not.toContain(SETTINGS_PATH);
  });

  it("екран входу — публічний маршрут: туди захист маршрутів веде гостя", (): void => {
    expect(routes).toContainEqual(expect.objectContaining({ path: LOGIN_PATH, access: "public" }));
  });

  it("кожен розділ веде на екран учасника сторінки «Запаси»", (): void => {
    const stocksPaths = routes
      .filter((route): boolean => route.access === "member" && route.page === "stocks")
      .map((route): string => route.path);
    const navPaths = appModules.flatMap((module): string[] =>
      module.nav ? [module.nav.path] : [],
    );

    expect(stocksPaths).toEqual(expect.arrayContaining(navPaths));
  });

  it("закріплений розділ на нижній панелі — не більше одного (ADR-031)", (): void => {
    const pinned = appModules.filter((module): boolean => module.nav?.pinned === true);

    expect(pinned.length).toBeLessThanOrEqual(1);
  });

  it("пункт меню «Валіза» веде на екран учасника сторінки trip", (): void => {
    expect(routes).toContainEqual(
      expect.objectContaining({ path: TRIP_PATH, access: "member", page: "trip" }),
    );
  });
});
