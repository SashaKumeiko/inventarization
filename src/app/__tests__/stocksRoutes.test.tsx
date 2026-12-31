import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { uk } from "../../shared/i18n/uk.ts";
import { App } from "../App.tsx";
import { createFakeAppStores, type FakeAppStores } from "../composition/__tests__/fakeAppStores.ts";
import { createAppContainer } from "../composition/appContainer.ts";
import { createAppModules } from "../composition/appModules.ts";
import { createAppRoutes } from "../composition/appRoutes.tsx";
import { LOGIN_PATH } from "../paths.ts";

let fake: FakeAppStores;

/** Застосунок зі справжнім реєстром модулів. */
function renderAt(...entries: string[]): ReturnType<typeof createMemoryRouter> {
  const modules = createAppModules(fake.stores);
  const router = createMemoryRouter(createAppRoutes(modules), { initialEntries: entries });
  render(<App router={router} container={createAppContainer(fake.stores, router, modules)} />);
  return router;
}

/** Активний пункт нижньої панелі. */
function activeSection(): string | null | undefined {
  return within(screen.getByRole("navigation", { name: uk.nav.ariaLabel }))
    .getAllByRole("link")
    .find((link): boolean => link.getAttribute("aria-current") === "page")?.textContent;
}

describe("адреси розділів «Запасів» (CAT-04)", (): void => {
  beforeEach((): void => {
    fake = createFakeAppStores();
    fake.setSignedIn(true);
  });

  it.each([
    { old: "/groceries", path: "/stocks/groceries", nav: "Продукти", title: "Продукти" },
    { old: "/chemicals", path: "/stocks/chemicals", nav: "Хімія", title: "Побутова хімія" },
    { old: "/pharmacy", path: "/stocks/pharmacy", nav: "Аптечка", title: "Аптечка" },
  ])("$old веде на $path без запису в історії", ({ old, path, nav, title }): void => {
    const router = renderAt(old);

    expect(router.state.location.pathname).toBe(path);
    expect(router.state.historyAction).toBe("REPLACE");
    screen.getByRole("heading", { level: 1, name: title });
    expect(activeSection()).toBe(nav);
    fireEvent.click(screen.getByRole("button", { name: uk.menu.open }));
    expect(screen.getByRole("link", { name: uk.menu.stocks }).getAttribute("aria-current")).toBe(
      "page",
    );
  });

  it("гість зі старою адресою після входу потрапляє в той самий розділ", (): void => {
    fake.setSignedIn(false);
    const router = renderAt("/pharmacy");
    expect(router.state.location.pathname).toBe(LOGIN_PATH);

    act((): void => fake.setSignedIn(true));

    expect(router.state.location.pathname).toBe("/stocks/pharmacy");
    screen.getByRole("heading", { level: 1, name: "Аптечка" });
  });

  it("/stocks чекає каталогу й веде на перший видимий розділ", (): void => {
    const router = renderAt("/stocks");
    screen.getByRole("heading", { level: 1, name: uk.menu.stocks });
    expect(screen.queryByRole("button", { name: uk.stocks.addOpen })).toBeNull();
    expect(router.state.location.pathname).toBe("/stocks");

    act((): void => fake.notifyCatalog({}));

    expect(router.state.location.pathname).toBe("/stocks/groceries");
    expect(activeSection()).toBe("Продукти");
  });

  it("перехід між розділами на панелі показує інший розділ", (): void => {
    const router = renderAt("/stocks/groceries");

    fireEvent.click(screen.getByRole("link", { name: "Аптечка" }));

    expect(router.state.location.pathname).toBe("/stocks/pharmacy");
    screen.getByRole("heading", { level: 1, name: "Аптечка" });
    expect(document.title).toBe("Аптечка · Домашні запаси");
  });
});
