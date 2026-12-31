import { fireEvent, render, screen } from "@testing-library/react";
import { List } from "lucide-react";
import { MemoryRouter, RouterProvider, createMemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import type { NavItem, PageNav } from "../../types/nav.ts";
import { BottomNav } from "../BottomNav.tsx";

function item(index: number): NavItem {
  const label = `Розділ ${index}`;
  return {
    page: "belongings",
    path: `/s${index}`,
    label,
    icon: List,
    order: index,
    count: null,
    ariaLabel: label,
  };
}

// Знімок, як його дає `AppLayoutViewModel` для шести розділів: групи по 4 і 2.
const nav: PageNav = {
  ariaLabel: uk.nav.ariaLabel,
  previousLabel: uk.nav.previous,
  nextLabel: uk.nav.next,
  pinned: null,
  groups: [
    { items: [1, 2, 3, 4].map(item), hasPrevious: false, hasNext: true },
    { items: [5, 6].map(item), hasPrevious: true, hasNext: false },
  ],
  paged: true,
};

// Знімок для чотирьох розділів: одна група, гортати нічого.
const singleGroupNav: PageNav = {
  ...nav,
  groups: [{ items: [1, 2, 3, 4].map(item), hasPrevious: false, hasNext: false }],
  paged: false,
};

function renderNav(
  activeGroup = 0,
  shownNav: PageNav = nav,
): ReturnType<typeof createMemoryRouter> {
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <BottomNav nav={shownNav} activeGroup={activeGroup} locationKey="start" inert={false} />
        ),
      },
    ],
    { initialEntries: ["/s1"] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

/** Панель без data router: `rerender` з іншими props зберігає її стан, як перехід у застосунку. */
function navElement(
  locationKey: string,
  activeGroup: number | null,
  shownNav: PageNav = nav,
): React.JSX.Element {
  return (
    <MemoryRouter initialEntries={["/s1"]}>
      <BottomNav nav={shownNav} activeGroup={activeGroup} locationKey={locationKey} inert={false} />
    </MemoryRouter>
  );
}

/** Жест основного вказівника по елементу: від `fromX` до `toX` зі зсувом `dy` по вертикалі. */
function swipe(element: Element, fromX: number, toX: number, dy = 0): void {
  fireEvent.pointerDown(element, { clientX: fromX, clientY: 10, isPrimary: true });
  fireEvent.pointerUp(element, { clientX: toX, clientY: 10 + dy, isPrimary: true });
}

function linkNames(): string[] {
  return screen.getAllByRole("link").map((link): string => link.getAttribute("aria-label") ?? "");
}

/** Вміст панелі: поля під стрілки (`div`) і список пунктів (`ul`) у порядку розмітки. */
function navParts(): string[] {
  return Array.from(screen.getByRole("navigation").children, (child): string =>
    child.tagName.toLowerCase(),
  );
}

describe("BottomNav", (): void => {
  it("одна група — без полів і стрілок, пункти на всю ширину", (): void => {
    renderNav(0, singleGroupNav);

    expect(navParts()).toEqual(["ul"]);
    expect(screen.queryAllByRole("button")).toEqual([]);
    expect(linkNames()).toEqual(["Розділ 1", "Розділ 2", "Розділ 3", "Розділ 4"]);
  });

  it("кілька груп — поля під стрілки по обидва боки на кожній групі", (): void => {
    renderNav();
    expect(navParts()).toEqual(["div", "ul", "div"]);

    fireEvent.click(screen.getByRole("button", { name: uk.nav.next }));

    expect(navParts()).toEqual(["div", "ul", "div"]);
  });

  it("стрілка показує наступну групу і зникає в кінці", (): void => {
    renderNav();
    expect(linkNames()).toEqual(["Розділ 1", "Розділ 2", "Розділ 3", "Розділ 4"]);
    expect(screen.queryByRole("button", { name: uk.nav.previous })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: uk.nav.next }));

    expect(linkNames()).toEqual(["Розділ 5", "Розділ 6"]);
    expect(screen.queryByRole("button", { name: uk.nav.next })).toBeNull();
    screen.getByRole("button", { name: uk.nav.previous });
  });

  it("коли остання стрілка зникає, фокус переходить на протилежну", (): void => {
    renderNav();

    fireEvent.click(screen.getByRole("button", { name: uk.nav.next }));

    expect(document.activeElement).toBe(screen.getByRole("button", { name: uk.nav.previous }));
  });

  it("під час відкриття показує групу активного розділу", (): void => {
    renderNav(1);
    expect(linkNames()).toEqual(["Розділ 5", "Розділ 6"]);
  });

  it("свайп ліворуч гортає вперед, а клік після свайпу не відкриває розділ", (): void => {
    const router = renderNav();
    const link = screen.getByRole("link", { name: "Розділ 2" });

    swipe(link, 200, 100, 4);
    expect(linkNames()).toEqual(["Розділ 5", "Розділ 6"]);

    // Браузер шле клік пункту, що тепер стоїть під пальцем (`detail` — кількість натискань).
    fireEvent.click(screen.getByRole("link", { name: "Розділ 6" }), { detail: 1 });
    expect(router.state.location.pathname).toBe("/s1");
  });

  it.each([
    { name: "вертикальний", dx: -50, dy: 80 },
    { name: "короткий", dx: -30, dy: 0 },
  ])("$name свайп не гортає", ({ dx, dy }): void => {
    renderNav();

    swipe(screen.getByRole("link", { name: "Розділ 2" }), 200, 200 + dx, dy);

    expect(linkNames()).toEqual(["Розділ 1", "Розділ 2", "Розділ 3", "Розділ 4"]);
  });

  it("свайп назад на першій групі нічого не робить", (): void => {
    renderNav();

    swipe(screen.getByRole("link", { name: "Розділ 2" }), 100, 200);

    expect(linkNames()).toEqual(["Розділ 1", "Розділ 2", "Розділ 3", "Розділ 4"]);
  });

  it("після переходу показує групу активного розділу", (): void => {
    const { rerender } = render(navElement("start", 0));

    rerender(navElement("next", 1));

    expect(linkNames()).toEqual(["Розділ 5", "Розділ 6"]);
  });

  it("після переходу на екран поза групами лишає показану групу", (): void => {
    const { rerender } = render(navElement("start", 0));
    fireEvent.click(screen.getByRole("button", { name: uk.nav.next }));

    rerender(navElement("next", null));

    expect(linkNames()).toEqual(["Розділ 5", "Розділ 6"]);
  });

  it("груп стало менше, поки показано останню, — панель показує ту, що є", (): void => {
    const { rerender } = render(navElement("start", 0));
    fireEvent.click(screen.getByRole("button", { name: uk.nav.next }));

    rerender(navElement("start", 0, singleGroupNav));

    expect(linkNames()).toEqual(["Розділ 1", "Розділ 2", "Розділ 3", "Розділ 4"]);
  });

  it("активний розділ з'явився в іншій групі без переходу — панель показує її", (): void => {
    const { rerender } = render(navElement("start", null, singleGroupNav));

    rerender(navElement("start", 1));

    expect(linkNames()).toEqual(["Розділ 5", "Розділ 6"]);
  });

  it("зміна назви розділу не гортає панель назад до активного", (): void => {
    const { rerender } = render(navElement("start", 0));
    fireEvent.click(screen.getByRole("button", { name: uk.nav.next }));

    rerender(navElement("start", 0, { ...nav }));

    expect(linkNames()).toEqual(["Розділ 5", "Розділ 6"]);
  });
});
