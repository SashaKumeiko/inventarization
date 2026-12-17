import { describe, expect, it } from "vitest";
import { LOGIN_PATH, SETTINGS_PATH } from "../../paths.ts";
import { createAppModules } from "../appModules.ts";
import { createFakeAppStores } from "./fakeAppStores.ts";
import type { ModuleRoute } from "../../registry/types.ts";

/** Найбільше пунктів на нижній панелі. */
const MAX_NAV_ITEMS = 5;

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

  it("нижня панель разом з «Налаштуваннями» — до 5 пунктів, кожен веде на екран учасника", (): void => {
    const memberRoutes = routes.filter((route): boolean => route.access === "member");
    const memberPaths = memberRoutes.map((route): string => route.path);
    const navPaths = appModules.flatMap((module): string[] =>
      module.nav ? [module.nav.path] : [],
    );

    expect([...navPaths, SETTINGS_PATH].length).toBeLessThanOrEqual(MAX_NAV_ITEMS);
    expect(memberPaths).toEqual(expect.arrayContaining(navPaths));
  });
});
