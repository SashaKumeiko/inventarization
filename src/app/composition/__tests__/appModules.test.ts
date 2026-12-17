import { describe, expect, it } from "vitest";
import { LOGIN_PATH, SETTINGS_PATH } from "../../paths.ts";
import { createAppModules } from "../appModules.ts";
import { createFakeAppStores } from "./fakeAppStores.ts";

/** Найбільше пунктів на нижній панелі. */
const MAX_NAV_ITEMS = 5;

// Помилки реєстру ловить цей тест, а не перевірки під час роботи застосунку (ADR-018).
describe("реєстр застосунку", () => {
  const appModules = createAppModules(createFakeAppStores().stores);
  const routes = appModules.flatMap((module) => module.routes);
  const paths = routes.map((route) => route.path);

  it("адреси модулів унікальні й не займають / та адрес оболонки", () => {
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).not.toContain("/");
    expect(paths).not.toContain(SETTINGS_PATH);
  });

  it("екран входу — публічний маршрут: туди захист маршрутів веде гостя", () => {
    expect(routes).toContainEqual(expect.objectContaining({ path: LOGIN_PATH, access: "public" }));
  });

  it("нижня панель разом з «Налаштуваннями» — до 5 пунктів, кожен веде на екран учасника", () => {
    const memberRoutes = routes.filter((route) => route.access === "member");
    const memberPaths = memberRoutes.map((route) => route.path);
    const navPaths = appModules.flatMap((module) => (module.nav ? [module.nav.path] : []));

    expect([...navPaths, SETTINGS_PATH].length).toBeLessThanOrEqual(MAX_NAV_ITEMS);
    expect(memberPaths).toEqual(expect.arrayContaining(navPaths));
  });
});
