import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { List } from "lucide-react";
import { createMemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../shared/i18n/uk.ts";
import { App } from "../App.tsx";
import {
  JOIN_PATH,
  JoinScreen,
  ONBOARDING_PATH,
  OnboardingScreen,
} from "../../modules/household/index.ts";
import { createAppContainer } from "../composition/appContainer.ts";
import { createAppRoutes } from "../composition/appRoutes.tsx";
import { createFakeAppStores, type FakeAppStores } from "../composition/__tests__/fakeAppStores.ts";
import menuStyles from "../layout/components/SideMenu.module.css";
import {
  LOGIN_PATH,
  SETTINGS_ACCOUNT_PATH,
  SETTINGS_HOUSEHOLD_PATH,
  SETTINGS_PATH,
  SETTINGS_SECTIONS_PATH,
  START_PATH,
} from "../paths.ts";
import { TRIP_START_PATH } from "../../modules/trip/index.ts";
import promptStyles from "../pwa/components/UpdatePrompt.module.css";
import type { AppModule, NavEntry } from "../registry/types.ts";
import { AccountScreen } from "../settings/index.ts";

// Оболонку перевіряємо на тестових модулях: екран входу без нижньої панелі, екрани учасника
// сторінки «Запаси» з пунктом на панелі, сторінка «Речі» з шістьма розділами (дві групи панелі),
// екран сторінки «Валіза», два розділи «Налаштувань» (зі справжнім «Акаунтом») й екран, що
// падає. `calls` записує скидання модулів і вихід.
const calls: string[] = [];
const modules: AppModule[] = [
  {
    id: "auth",
    routes: [{ path: "/login", access: "public", Component: (): string => "Екран входу" }],
  },
  {
    id: "household",
    routes: [
      { path: ONBOARDING_PATH, access: "signedIn", Component: OnboardingScreen },
      { path: JOIN_PATH, access: "signedIn", Component: JoinScreen },
    ],
  },
  {
    id: "items",
    routes: [
      {
        path: "/items",
        access: "member",
        page: "stocks",
        Component: (): string => "Екран позицій",
      },
      {
        path: START_PATH,
        access: "member",
        page: "stocks",
        Component: (): string => "Стартовий екран",
      },
    ],
    nav: [{ page: "stocks", path: "/items", label: "Позиції", icon: List, order: 10 }],
    reset: (): void => {
      calls.push("reset items");
    },
  },
  {
    id: "broken",
    routes: [
      {
        path: "/broken",
        access: "member",
        page: "stocks",
        Component: (): never => {
          throw new Error("Технічна деталь");
        },
      },
    ],
  },
  {
    id: "things",
    routes: [
      {
        path: "/things/:section",
        access: "member",
        page: "belongings",
        Component: (): string => "Екран розділу речей",
      },
    ],
    nav: [1, 2, 3, 4, 5, 6].map((index): NavEntry => ({
      page: "belongings",
      path: `/things/${index}`,
      label: `Розділ речей ${index}`,
      icon: List,
      order: index,
    })),
  },
  {
    id: "trip",
    routes: [
      {
        path: TRIP_START_PATH,
        access: "member",
        page: "trip",
        Component: (): string => "Екран речей",
      },
    ],
  },
  {
    id: "settings",
    routes: [
      {
        path: `${SETTINGS_SECTIONS_PATH}/:page?`,
        access: "member",
        page: "settings",
        Component: (): string => "Розділ розділів",
      },
      {
        path: SETTINGS_HOUSEHOLD_PATH,
        access: "member",
        page: "settings",
        Component: (): string => "Розділ домогосподарства",
      },
      { path: SETTINGS_ACCOUNT_PATH, access: "member", page: "settings", Component: AccountScreen },
    ],
    nav: [
      { page: "settings", path: SETTINGS_ACCOUNT_PATH, label: "Акаунт", icon: List, order: 20 },
      { page: "settings", path: SETTINGS_HOUSEHOLD_PATH, label: "Дім", icon: List, order: 10 },
      { page: "settings", path: SETTINGS_SECTIONS_PATH, label: "Розділи", icon: List, order: 0 },
    ],
  },
];

let fake: FakeAppStores;

function renderAt(path: string | string[]): ReturnType<typeof createMemoryRouter> {
  const entries = typeof path === "string" ? [path] : path;
  const router = createMemoryRouter(createAppRoutes(modules), {
    initialEntries: entries,
    initialIndex: entries.length - 1,
  });
  render(<App router={router} container={createAppContainer(fake.stores, router, modules)} />);
  return router;
}

function updatePromptRegion(): Element | null {
  return screen.getByText(uk.update.available).closest("[aria-live]");
}

/** Затемнення під відкритим меню: у нього немає ролі, бо меню закриває ще й Esc. */
function menuBackdrop(): Element {
  const backdrop = document.querySelector(`.${menuStyles.backdrop}`);
  if (backdrop === null) {
    throw new Error("Затемнення меню немає");
  }
  return backdrop;
}

// Стан входу без Firebase: його повідомляє підмінений api.
beforeEach((): void => {
  fake = createFakeAppStores();
  fake.setSignedIn(true);
});

afterEach((): void => {
  calls.length = 0;
  vi.restoreAllMocks();
});

describe("оболонка застосунку", (): void => {
  it("/ і невідома адреса ведуть на стартову сторінку", (): void => {
    expect(renderAt("/").state.location.pathname).toBe(START_PATH);
    expect(renderAt("/no-such-page").state.location.pathname).toBe(START_PATH);
  });

  it("екран учасника — з нижньою панеллю й активним пунктом", (): void => {
    renderAt("/items");

    screen.getByText("Екран позицій");
    screen.getByRole("navigation", { name: uk.nav.ariaLabel });
    expect(screen.getByRole("link", { name: "Позиції" }).getAttribute("aria-current")).toBe("page");
    expect(screen.queryByRole("link", { name: uk.menu.settings })).toBeNull();
  });

  it("«Речі»: меню підсвічує сторінку, нижня панель — лише її розділи групою з активним", (): void => {
    renderAt("/things/5");

    screen.getByText("Екран розділу речей");
    const bottomNav = screen.getByRole("navigation", { name: uk.nav.ariaLabel });
    expect(
      within(bottomNav)
        .getAllByRole("link")
        .map((link): string | null => link.textContent),
    ).toEqual(["Розділ речей 5", "Розділ речей 6"]);
    expect(
      within(bottomNav).getByRole("link", { name: "Розділ речей 5" }).getAttribute("aria-current"),
    ).toBe("page");
    within(bottomNav).getByRole("button", { name: uk.nav.previous });
    expect(within(bottomNav).queryByRole("link", { name: "Позиції" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: uk.menu.open }));
    expect(
      screen.getByRole("link", { name: uk.menu.belongings }).getAttribute("aria-current"),
    ).toBe("page");
    expect(
      screen.getByRole("link", { name: uk.menu.stocks }).getAttribute("aria-current"),
    ).toBeNull();
  });

  it("з другої групи «Речей» на «Запаси» — панель «Запасів» без стрілок", (): void => {
    const router = renderAt("/things/6");
    fireEvent.click(screen.getByRole("button", { name: uk.menu.open }));

    fireEvent.click(screen.getByRole("link", { name: uk.menu.stocks }));

    expect(router.state.location.pathname).toBe(START_PATH);
    const bottomNav = screen.getByRole("navigation", { name: uk.nav.ariaLabel });
    within(bottomNav).getByRole("link", { name: "Позиції" });
    expect(within(bottomNav).queryByRole("button")).toBeNull();
  });

  it("бургер відкриває меню й стає хрестиком; «Запаси» активні на будь-якому екрані запасів", (): void => {
    renderAt("/items");
    const burger = screen.getByRole("button", { name: uk.menu.open });
    expect(burger.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("navigation", { name: uk.menu.ariaLabel })).toBeNull();

    fireEvent.click(burger);

    const menu = screen.getByRole("navigation", { name: uk.menu.ariaLabel });
    expect(burger.getAttribute("aria-controls")).toBe(menu.id);
    expect(burger.getAttribute("aria-expanded")).toBe("true");
    expect(burger.getAttribute("aria-label")).toBe(uk.menu.close);
    const stocks = screen.getByRole("link", { name: uk.menu.stocks });
    expect(stocks.getAttribute("aria-current")).toBe("page");
    expect(document.activeElement).toBe(stocks);
    expect(
      screen.getByRole("link", { name: uk.menu.settings }).getAttribute("aria-current"),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: uk.menu.close }));

    expect(screen.queryByRole("navigation", { name: uk.menu.ariaLabel })).toBeNull();
    expect(burger.getAttribute("aria-label")).toBe(uk.menu.open);
    expect(document.activeElement).toBe(burger);
  });

  it("вибір пункту закриває меню й відкриває сторінку без нижньої панелі", (): void => {
    const router = renderAt("/items");
    fireEvent.click(screen.getByRole("button", { name: uk.menu.open }));

    fireEvent.click(screen.getByRole("link", { name: uk.menu.trip }));

    expect(router.state.location.pathname).toBe(TRIP_START_PATH);
    screen.getByText("Екран речей");
    expect(screen.queryByRole("navigation", { name: uk.menu.ariaLabel })).toBeNull();
    expect(screen.queryByRole("navigation", { name: uk.nav.ariaLabel })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: uk.menu.open }));
    expect(screen.getByRole("link", { name: uk.menu.trip }).getAttribute("aria-current")).toBe(
      "page",
    );
  });

  it("меню закривають Esc і тап по затемненню", (): void => {
    renderAt("/items");
    const burger = screen.getByRole("button", { name: uk.menu.open });

    fireEvent.click(burger);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(burger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(burger);
    fireEvent.click(menuBackdrop());
    expect(burger.getAttribute("aria-expanded")).toBe("false");
    expect(document.querySelector(`.${menuStyles.backdrop}`)).toBeNull();
  });

  // jsdom не знає властивості `inert`, тож перевіряємо атрибут.
  it("поки меню відкрите, вміст і нижня панель недоступні", (): void => {
    renderAt("/items");
    const main = screen.getByRole("main");
    const bottomNav = screen.getByRole("navigation", { name: uk.nav.ariaLabel });

    fireEvent.click(screen.getByRole("button", { name: uk.menu.open }));
    expect(main.hasAttribute("inert")).toBe(true);
    expect(bottomNav.hasAttribute("inert")).toBe(true);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(main.hasAttribute("inert")).toBe(false);
    expect(bottomNav.hasAttribute("inert")).toBe(false);
  });

  it("перехід назад без пункту меню закриває меню", async (): Promise<void> => {
    const router = renderAt([TRIP_START_PATH, "/items"]);
    fireEvent.click(screen.getByRole("button", { name: uk.menu.open }));

    await act(async (): Promise<void> => {
      await router.navigate(-1);
    });

    screen.getByText("Екран речей");
    expect(screen.queryByRole("navigation", { name: uk.menu.ariaLabel })).toBeNull();
    expect(screen.getByRole("button", { name: uk.menu.open }).getAttribute("aria-expanded")).toBe(
      "false",
    );
  });

  it("шапка показує назву активної сторінки при переходах між сторінками", async (): Promise<void> => {
    const router = renderAt("/items");
    const header = screen.getByRole("banner");
    expect(within(header).getByText(uk.menu.stocks)).toBeTruthy();

    await act(async (): Promise<void> => {
      await router.navigate(TRIP_START_PATH);
    });
    expect(within(header).getByText(uk.menu.trip)).toBeTruthy();
    expect(within(header).queryByText(uk.menu.stocks)).toBeNull();
  });

  it("індикатор офлайну з'являється і зникає в постійній області aria-live", (): void => {
    renderAt("/items");
    const region = screen.getByRole("banner").querySelector("[aria-live]");
    expect(region?.textContent).toBe("");

    act((): void => fake.setOnline(false));
    expect(region?.textContent).toBe(uk.connectivity.offline);

    act((): void => fake.setOnline(true));
    expect(region?.textContent).toBe("");
  });

  it("поки сесія відновлюється — splash замість екрана", (): void => {
    fake = createFakeAppStores();
    const router = renderAt("/items");

    screen.getByText(uk.app.title);
    expect(screen.queryByText("Екран позицій")).toBeNull();
    expect(router.state.location.pathname).toBe("/items");
  });

  it("гостя веде на вхід, а після входу повертає на сторінку, з якої перенаправили", (): void => {
    fake.setSignedIn(false);
    const router = renderAt("/items");

    screen.getByText("Екран входу");
    expect(router.state.location.pathname).toBe(LOGIN_PATH);
    expect(router.state.historyAction).toBe("REPLACE");

    act((): void => {
      fake.setSignedIn(true);
    });

    screen.getByText("Екран позицій");
    expect(router.state.location.pathname).toBe("/items");
  });

  it("екран входу учаснику не показується", (): void => {
    const router = renderAt(LOGIN_PATH);

    expect(screen.queryByText("Екран входу")).toBeNull();
    expect(router.state.location.pathname).toBe(START_PATH);
  });

  it("користувач без домогосподарства з member-маршруту потрапляє на онбординг", (): void => {
    fake = createFakeAppStores({ hasHousehold: false });
    fake.setSignedIn(true);
    const router = renderAt("/items");

    screen.getByRole("heading", { name: uk.household.onboardingTitle });
    expect(router.state.location.pathname).toBe("/onboarding");
  });

  it("онбординг має обов’язкові поля та веде до зарезервованого входу HOUSE-03", (): void => {
    fake = createFakeAppStores({ hasHousehold: false });
    fake.setSignedIn(true);
    const router = renderAt("/onboarding");

    screen.getByRole("textbox", { name: uk.household.displayNameLabel });
    screen.getByRole("textbox", { name: uk.household.householdNameLabel });
    fireEvent.click(screen.getByRole("button", { name: uk.household.join }));
    screen.getByRole("heading", { name: uk.household.joinTitle });
    screen.getByRole("textbox", { name: uk.household.displayNameLabel });
    expect(router.state.location.pathname).toBe("/join");
  });

  it.each([
    { path: ONBOARDING_PATH, label: uk.household.householdNameLabel },
    { path: JOIN_PATH, label: uk.household.inviteCodeLabel },
  ])("втрата мережі не прибирає екран $path і введений текст", ({ path, label }): void => {
    fake = createFakeAppStores({ hasHousehold: false });
    fake.setSignedIn(true);
    renderAt(path);
    fireEvent.change(screen.getByRole("textbox", { name: label }), { target: { value: "ABCD" } });

    act((): void => {
      fake.setOnline(false);
      fake.notifyProfile(null, { fromCache: true });
    });

    expect(screen.getByRole<HTMLInputElement>("textbox", { name: label }).value).toBe("ABCD");
  });

  it("/settings веде на перший розділ; «Налаштування» мають нижню панель зі своїми розділами", (): void => {
    const router = renderAt(SETTINGS_PATH);

    expect(router.state.location.pathname).toBe(SETTINGS_SECTIONS_PATH);
    screen.getByText("Розділ розділів");
    const bottomNav = screen.getByRole("navigation", { name: uk.nav.ariaLabel });
    expect(
      within(bottomNav)
        .getAllByRole("link")
        .map((link): string | null => link.textContent),
    ).toEqual(["Розділи", "Дім", "Акаунт"]);
    expect(
      within(bottomNav).getByRole("link", { name: "Розділи" }).getAttribute("aria-current"),
    ).toBe("page");
    expect(within(bottomNav).queryByRole("button")).toBeNull();

    fireEvent.click(within(bottomNav).getByRole("link", { name: "Дім" }));
    expect(router.state.location.pathname).toBe(SETTINGS_HOUSEHOLD_PATH);
    screen.getByText("Розділ домогосподарства");

    fireEvent.click(within(bottomNav).getByRole("link", { name: "Акаунт" }));

    expect(router.state.location.pathname).toBe(SETTINGS_ACCOUNT_PATH);
    screen.getByRole("heading", { level: 1, name: uk.settings.account });
    screen.getByText("Оля");
    screen.getByText("olia@example.com");
    fireEvent.click(screen.getByRole("button", { name: uk.menu.open }));
    expect(screen.getByRole("link", { name: uk.menu.settings }).getAttribute("aria-current")).toBe(
      "page",
    );
  });

  it("«Вийти» з підтвердженням скидає модулі, потім виходить; «Назад» не повертає до даних", async (): Promise<void> => {
    // Як справжній api: після signOut підписка повідомляє signedOut.
    fake = createFakeAppStores({
      signOut: async (): Promise<void> => {
        calls.push("signOut");
        fake.setSignedIn(false);
      },
    });
    fake.setSignedIn(true);
    const router = renderAt(["/items", SETTINGS_ACCOUNT_PATH]);

    fireEvent.click(screen.getByRole("button", { name: uk.settings.signOut }));
    screen.getByText(uk.settings.signOutQuestion);
    expect(calls).toEqual([]);

    await act(async (): Promise<void> => {
      fireEvent.click(screen.getByRole("button", { name: uk.settings.signOutConfirm }));
    });

    expect(calls).toEqual(["reset items", "signOut"]);
    screen.getByText("Екран входу");
    // Без `from`: після наступного входу відкриється стартова сторінка, а не «Налаштування».
    expect(router.state.location).toMatchObject({ pathname: LOGIN_PATH, search: "" });

    await act((): Promise<void> => router.navigate(-1));

    expect(screen.queryByText("Екран позицій")).toBeNull();
    screen.getByText("Екран входу");
    expect(router.state.location.pathname).toBe(LOGIN_PATH);
  });

  it("підказка оновлення видна на маршруті без нижньої панелі", (): void => {
    fake.setSignedIn(false);
    fake.announceUpdate();
    renderAt(LOGIN_PATH);

    expect(screen.queryByRole("navigation")).toBeNull();
    screen.getByRole("button", { name: uk.update.action });
    expect(updatePromptRegion()?.classList.contains(promptStyles.aboveBottomNav)).toBe(false);
  });

  it("помилка рендеру екрана показує український екран помилки без технічних деталей", (): void => {
    // Помилку в консоль пишуть React Router і React; у тесті приглушуємо вивід.
    vi.spyOn(console, "error").mockImplementation((): void => {});
    const router = renderAt("/broken");

    screen.getByRole("heading", { level: 1, name: uk.error.title });
    screen.getByText(uk.error.message);
    screen.getByRole("button", { name: uk.error.retry });
    expect(screen.queryByText(/Технічна деталь/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: uk.error.home }));

    expect(router.state.location.pathname).toBe(START_PATH);
    expect(router.state.historyAction).toBe("REPLACE");
    screen.getByText("Стартовий екран");
  });

  it("підказка оновлення видна й на екрані помилки", (): void => {
    vi.spyOn(console, "error").mockImplementation((): void => {});
    fake.announceUpdate();
    renderAt("/broken");

    screen.getByRole("heading", { level: 1, name: uk.error.title });
    screen.getByRole("button", { name: uk.update.action });
    expect(updatePromptRegion()?.classList.contains(promptStyles.aboveBottomNav)).toBe(false);
  });

  it.each(["/items", "/things/1", SETTINGS_ACCOUNT_PATH])(
    "%s — на екрані з нижньою панеллю підказка стоїть над нею",
    (path): void => {
      fake.announceUpdate();
      renderAt(path);

      expect(updatePromptRegion()?.classList.contains(promptStyles.aboveBottomNav)).toBe(true);
    },
  );

  it("сторінка без записів nav — з шапкою, але без нижньої панелі й відступу підказки", (): void => {
    fake.announceUpdate();
    renderAt(TRIP_START_PATH);

    screen.getByRole("button", { name: uk.menu.open });
    expect(screen.queryByRole("navigation", { name: uk.nav.ariaLabel })).toBeNull();
    expect(updatePromptRegion()?.classList.contains(promptStyles.aboveBottomNav)).toBe(false);
  });
});
