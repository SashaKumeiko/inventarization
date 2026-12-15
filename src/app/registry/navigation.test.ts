import { House, List, Pill, Settings, ShoppingCart, Wrench } from "lucide-react";
import { describe, expect, it } from "vitest";
import { uk } from "../../shared/i18n/uk.ts";
import { appModules } from "./appModules.ts";
import { buildNavItems, MAX_NAV_ITEMS } from "./navigation.ts";
import type { AppModule } from "./types.ts";

function moduleWithNav(id: string, path: string, order: number, icon = List): AppModule {
  return { id, routes: [], nav: { path, label: id, icon, order } };
}

describe("buildNavItems", () => {
  it("будує пункти з модулів, що мають nav, і пропускає решту", () => {
    const modules: AppModule[] = [
      moduleWithNav("home", "/", 10, House),
      { id: "hidden", routes: [{ path: "hidden" }] },
      moduleWithNav("settings", "/settings", 100, Settings),
    ];

    expect(buildNavItems(modules)).toEqual([
      { moduleId: "home", path: "/", label: "home", icon: House, end: true },
      { moduleId: "settings", path: "/settings", label: "settings", icon: Settings, end: false },
    ]);
  });

  it("впорядковує за order незалежно від порядку реєстрації", () => {
    const modules = [
      moduleWithNav("settings", "/settings", 100),
      moduleWithNav("chemicals", "/chemicals", 20),
      moduleWithNav("home", "/", 10),
    ];

    expect(buildNavItems(modules).map((item) => item.moduleId)).toEqual([
      "home",
      "chemicals",
      "settings",
    ]);
  });

  it("за однакового order зберігає порядок реєстрації", () => {
    const modules = [moduleWithNav("b", "/b", 1), moduleWithNav("a", "/a", 1)];

    expect(buildNavItems(modules).map((item) => item.moduleId)).toEqual(["b", "a"]);
  });

  it("точний збіг (end) лише для кореня, щоб вкладені екрани модуля лишали пункт активним", () => {
    const items = buildNavItems([
      moduleWithNav("home", "/", 1),
      moduleWithNav("c", "/chemicals", 2),
    ]);

    expect(items.map((item) => item.end)).toEqual([true, false]);
  });

  it("повертає порожній список для порожнього реєстру", () => {
    expect(buildNavItems([])).toEqual([]);
  });

  it(`дозволяє ${MAX_NAV_ITEMS} пунктів і кидає помилку на більшій кількості`, () => {
    const icons = [House, List, Pill, Wrench, ShoppingCart, Settings];
    const modules = icons.map((icon, index) =>
      moduleWithNav(`m${index}`, `/m${index}`, index, icon),
    );

    expect(buildNavItems(modules.slice(0, MAX_NAV_ITEMS))).toHaveLength(MAX_NAV_ITEMS);
    expect(() => buildNavItems(modules)).toThrow(/at most 5/);
  });

  it("кидає помилку, якщо два пункти ведуть на той самий шлях", () => {
    const modules = [moduleWithNav("a", "/same", 1), moduleWithNav("b", "/same", 2)];

    expect(() => buildNavItems(modules)).toThrow(/Duplicate bottom navigation path/);
  });
});

describe("реєстр застосунку", () => {
  it("дає коректну нижню навігацію: Головна і Налаштування з текстами з uk.ts", () => {
    const items = buildNavItems(appModules);

    expect(items.length).toBeLessThanOrEqual(MAX_NAV_ITEMS);
    expect(items.map(({ path, label }) => ({ path, label }))).toEqual([
      { path: "/", label: uk.nav.home },
      { path: "/settings", label: uk.nav.settings },
    ]);
  });
});
