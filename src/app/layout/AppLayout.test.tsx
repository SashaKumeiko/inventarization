import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { uk } from "../../shared/i18n/uk.ts";
import { appRoutes } from "../routes.tsx";

function renderAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("оболонка застосунку", () => {
  it("показує екран і позначає активний пункт навігації через aria-current", () => {
    renderAt("/settings");

    expect(screen.getByRole("heading", { level: 1, name: uk.settings.title })).toBeDefined();
    const nav = screen.getByRole("navigation", { name: uk.nav.ariaLabel });
    expect(nav).toBeDefined();
    expect(screen.getByRole("link", { name: uk.nav.settings }).getAttribute("aria-current")).toBe(
      "page",
    );
    expect(screen.getByRole("link", { name: uk.nav.home }).getAttribute("aria-current")).toBeNull();
  });

  it("на головній активний лише пункт «Головна»", () => {
    renderAt("/");

    expect(screen.getByRole("heading", { level: 1, name: uk.home.title })).toBeDefined();
    expect(screen.getByRole("link", { name: uk.nav.home }).getAttribute("aria-current")).toBe(
      "page",
    );
    expect(
      screen.getByRole("link", { name: uk.nav.settings }).getAttribute("aria-current"),
    ).toBeNull();
  });

  it("невідома адреса веде на головну", () => {
    const router = renderAt("/no-such-page");

    expect(router.state.location.pathname).toBe("/");
    expect(screen.getByRole("heading", { level: 1, name: uk.home.title })).toBeDefined();
  });
});
