import { act, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "../modules/auth/index.ts";
import { uk } from "../shared/i18n/uk.ts";
import { LOGIN_PATH, START_PATH } from "./paths.ts";
import promptStyles from "./pwa/components/UpdatePrompt.module.css";
import { useUpdateStore } from "./pwa/stores/updateStore.ts";
import type { AppModule } from "./registry/types.ts";
import { appRoutes } from "./routes.tsx";

// Оболонку перевіряємо на тестових модулях: екран входу без нижньої панелі, екран учасника
// з пунктом на панелі й екран, що падає. `calls` записує скидання модулів і вихід.
const calls = vi.hoisted((): string[] => []);
vi.mock("./registry/appModules.ts", async () => {
  const { List } = await import("lucide-react");
  const appModules: AppModule[] = [
    {
      id: "auth",
      routes: [{ path: "/login", access: "public", Component: () => "Екран входу" }],
      settingsSection: () => "Секція профілю",
    },
    {
      id: "items",
      routes: [{ path: "/items", access: "member", Component: () => "Екран позицій" }],
      nav: { path: "/items", label: "Позиції", icon: List, order: 10 },
      settingsSection: () => "Секція коду",
      reset: () => calls.push("reset items"),
    },
    {
      id: "broken",
      routes: [
        {
          path: "/broken",
          access: "member",
          Component: () => {
            throw new Error("Технічна деталь");
          },
        },
      ],
    },
  ];
  return { appModules };
});

function renderAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

function updatePromptRegion(): Element | null {
  return screen.getByText(uk.update.available).closest("[aria-live]");
}

// Стан входу без Firebase: store не запускаємо, а задаємо його стан напряму.
beforeEach(() => {
  useAuthStore.setState({ status: "signedIn" });
});

afterEach(() => {
  useUpdateStore.setState(useUpdateStore.getInitialState(), true);
  useAuthStore.setState(useAuthStore.getInitialState(), true);
  calls.length = 0;
  vi.restoreAllMocks();
});

describe("оболонка застосунку", () => {
  it("/ і невідома адреса ведуть на стартову сторінку", () => {
    expect(renderAt("/").state.location.pathname).toBe(START_PATH);
    expect(renderAt("/no-such-page").state.location.pathname).toBe(START_PATH);
  });

  it("екран учасника — з нижньою панеллю й активним пунктом", () => {
    renderAt("/items");

    screen.getByText("Екран позицій");
    screen.getByRole("navigation", { name: uk.nav.ariaLabel });
    expect(screen.getByRole("link", { name: "Позиції" }).getAttribute("aria-current")).toBe("page");
    expect(
      screen.getByRole("link", { name: uk.nav.settings }).getAttribute("aria-current"),
    ).toBeNull();
  });

  it("поки сесія відновлюється — splash замість екрана", () => {
    useAuthStore.setState({ status: "loading" });
    const router = renderAt("/items");

    screen.getByText(uk.app.title);
    expect(screen.queryByText("Екран позицій")).toBeNull();
    expect(router.state.location.pathname).toBe("/items");
  });

  it("гостя веде на вхід, а після входу повертає на сторінку, з якої перенаправили", () => {
    useAuthStore.setState({ status: "signedOut" });
    const router = renderAt("/items");

    screen.getByText("Екран входу");
    expect(router.state.location.pathname).toBe(LOGIN_PATH);
    expect(router.state.historyAction).toBe("REPLACE");

    act(() => {
      useAuthStore.setState({ status: "signedIn" });
    });

    screen.getByText("Екран позицій");
    expect(router.state.location.pathname).toBe("/items");
  });

  it("екран входу учаснику не показується", () => {
    const router = renderAt(LOGIN_PATH);

    expect(screen.queryByText("Екран входу")).toBeNull();
    expect(router.state.location.pathname).toBe(START_PATH);
  });

  it("«Налаштування» складаються із секцій модулів у порядку реєстрації", () => {
    renderAt("/settings");

    screen.getByRole("heading", { level: 1, name: uk.settings.title });
    expect(document.body.textContent).toMatch(/Секція профілю.*Секція коду/);
  });

  it("«Вийти» з підтвердженням скидає модулі, потім виходить; «Назад» не повертає до даних", async () => {
    // Вихід без Firebase: як справжній api, повідомляємо signedOut після signOut.
    useAuthStore.setState({
      signOut: async () => {
        calls.push("signOut");
        useAuthStore.setState({ status: "signedOut", user: null });
      },
    });
    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/items", "/settings"],
      initialIndex: 1,
    });
    render(<RouterProvider router={router} />);

    fireEvent.click(screen.getByRole("button", { name: uk.settings.signOut }));
    screen.getByText(uk.settings.signOutQuestion);
    expect(calls).toEqual([]);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: uk.settings.signOutConfirm }));
    });

    expect(calls).toEqual(["reset items", "signOut"]);
    screen.getByText("Екран входу");
    // Без `from`: після наступного входу відкриється стартова сторінка, а не «Налаштування».
    expect(router.state.location).toMatchObject({ pathname: LOGIN_PATH, search: "" });

    await act(() => router.navigate(-1));

    expect(screen.queryByText("Екран позицій")).toBeNull();
    screen.getByText("Екран входу");
    expect(router.state.location.pathname).toBe(LOGIN_PATH);
  });

  it("підказка оновлення видна на маршруті без нижньої панелі", () => {
    useAuthStore.setState({ status: "signedOut" });
    useUpdateStore.setState({ status: "available" });
    renderAt(LOGIN_PATH);

    expect(screen.queryByRole("navigation")).toBeNull();
    screen.getByRole("button", { name: uk.update.action });
    expect(updatePromptRegion()?.classList.contains(promptStyles.aboveBottomNav)).toBe(false);
  });

  it("помилка рендеру екрана показує український екран помилки без технічних деталей", () => {
    // Помилку в консоль пишуть React Router і React; у тесті приглушуємо вивід.
    vi.spyOn(console, "error").mockImplementation(() => {});
    const router = renderAt("/broken");

    screen.getByRole("heading", { level: 1, name: uk.error.title });
    screen.getByText(uk.error.message);
    screen.getByRole("button", { name: uk.error.retry });
    expect(screen.queryByText(/Технічна деталь/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: uk.error.home }));

    expect(router.state.location.pathname).toBe(START_PATH);
    expect(router.state.historyAction).toBe("REPLACE");
    screen.getByRole("heading", { level: 1, name: uk.settings.title });
  });

  it("підказка оновлення видна й на екрані помилки", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    useUpdateStore.setState({ status: "available" });
    renderAt("/broken");

    screen.getByRole("heading", { level: 1, name: uk.error.title });
    screen.getByRole("button", { name: uk.update.action });
    expect(updatePromptRegion()?.classList.contains(promptStyles.aboveBottomNav)).toBe(false);
  });

  it("на екрані з нижньою панеллю підказка стоїть над нею", () => {
    useUpdateStore.setState({ status: "available" });
    renderAt("/items");

    expect(updatePromptRegion()?.classList.contains(promptStyles.aboveBottomNav)).toBe(true);
  });
});
