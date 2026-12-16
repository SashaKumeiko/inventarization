import { fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { uk } from "../shared/i18n/uk.ts";
import { START_PATH } from "./paths.ts";
import promptStyles from "./pwa/components/UpdatePrompt.module.css";
import { useUpdateStore } from "./pwa/stores/updateStore.ts";
import type { AppModule } from "./registry/types.ts";
import { appRoutes } from "./routes.tsx";

// Справжній реєстр поки порожній, тож оболонку перевіряємо на тестових модулях:
// публічний екран без нижньої панелі, екран учасника з пунктом на панелі й екран, що падає.
vi.mock("./registry/appModules.ts", async () => {
  const { List } = await import("lucide-react");
  const appModules: AppModule[] = [
    {
      id: "auth",
      routes: [{ path: "/welcome", access: "public", Component: () => "Екран входу" }],
      settingsSection: () => "Секція профілю",
    },
    {
      id: "items",
      routes: [{ path: "/items", access: "member", Component: () => "Екран позицій" }],
      nav: { path: "/items", label: "Позиції", icon: List, order: 10 },
      settingsSection: () => "Секція коду",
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

afterEach(() => {
  useUpdateStore.setState(useUpdateStore.getInitialState(), true);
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

  it("публічний екран учаснику не показується", () => {
    // Заглушка до AUTH-01 вважає кожного учасником домогосподарства.
    renderAt("/welcome");

    expect(screen.queryByText("Екран входу")).toBeNull();
  });

  it("«Налаштування» складаються із секцій модулів у порядку реєстрації", () => {
    renderAt("/settings");

    screen.getByRole("heading", { level: 1, name: uk.settings.title });
    expect(document.body.textContent).toMatch(/Секція профілю.*Секція коду/);
  });

  it("підказка оновлення видна на маршруті без нижньої панелі", () => {
    useUpdateStore.setState({ status: "available" });
    renderAt("/welcome");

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
