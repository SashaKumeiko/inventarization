import { describe, expect, it } from "vitest";
import { collectRoutes } from "./routes.ts";
import type { AppModule } from "./types.ts";

describe("collectRoutes", () => {
  it("збирає маршрути всіх модулів у порядку реєстрації", () => {
    const modules: AppModule[] = [
      { id: "home", routes: [{ index: true }] },
      { id: "chemicals", routes: [{ path: "chemicals" }, { path: "chemicals/:itemId" }] },
      { id: "settings", routes: [{ path: "settings" }] },
    ];

    expect(collectRoutes(modules).map((route) => route.path ?? "(index)")).toEqual([
      "(index)",
      "chemicals",
      "chemicals/:itemId",
      "settings",
    ]);
  });

  it("кидає помилку, якщо два модулі реєструють той самий шлях (з / на початку чи без)", () => {
    const modules: AppModule[] = [
      { id: "a", routes: [{ path: "settings" }] },
      { id: "b", routes: [{ path: "/settings" }] },
    ];

    expect(() => collectRoutes(modules)).toThrow(/Duplicate route "\/settings" in module "b"/);
  });

  it("вважає index-маршрут і шлях / тим самим маршрутом", () => {
    const modules: AppModule[] = [
      { id: "home", routes: [{ index: true }] },
      { id: "other", routes: [{ path: "/" }] },
    ];

    expect(() => collectRoutes(modules)).toThrow(/Duplicate route/);
  });
});
