import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, RouterProvider, Routes, createMemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { ViewModelContainerContext } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import {
  belongingDocument,
  createTestBelongingsSection,
} from "../../viewmodels/__tests__/testBelongingsSection.ts";
import { BELONGINGS_ROUTE } from "../../consts/paths.ts";
import { BelongingsSectionScreen } from "../BelongingsSectionScreen.tsx";

function renderScreen(path: string): ReturnType<typeof createTestBelongingsSection> {
  const test = createTestBelongingsSection();
  render(
    <ViewModelContainerContext value={test.container}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={BELONGINGS_ROUTE} element={<BelongingsSectionScreen />} />
        </Routes>
      </MemoryRouter>
    </ViewModelContainerContext>,
  );
  return test;
}

function rowNames(): (string | null)[] {
  return screen.getAllByRole("rowheader").map((cell): string | null => cell.textContent);
}

describe("BelongingsSectionScreen", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("дотик до заголовка сортує таблицю розділу й показує напрям", (): void => {
    const { notify } = renderScreen("/belongings/clothes");
    act((): void =>
      notify({
        b1: { ...belongingDocument, name: "Кросівки", category: "shoes" },
        b2: { ...belongingDocument, name: "Анорак", category: "outerwear" },
        b3: { ...belongingDocument, name: "Зарядка", module: "electronics", category: "chargers" },
      }),
    );

    screen.getByRole("heading", { level: 1, name: uk.belongings.sections.clothes });
    expect(rowNames()).toEqual(["Анорак", "Кросівки"]);
    const nameHeader = screen.getByRole("columnheader", { name: uk.itemTable.nameLabel });
    expect(nameHeader.getAttribute("aria-sort")).toBe("ascending");

    fireEvent.click(screen.getByRole("button", { name: uk.itemTable.nameLabel }));

    expect(rowNames()).toEqual(["Кросівки", "Анорак"]);
    expect(nameHeader.getAttribute("aria-sort")).toBe("descending");
  });

  it("порожній розділ пояснює, що речей ще немає", (): void => {
    const { notify } = renderScreen("/belongings/documents");
    act((): void => notify({}));

    screen.getByText(uk.belongings.emptyMessage(uk.belongings.sections.documents));
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("невідомий розділ веде на перший", (): void => {
    renderScreen("/belongings/unknown");

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      uk.belongings.sections.clothes,
    );
  });

  it("перехід на інший розділ у тому самому роутері показує його речі й скидає пошук", async (): Promise<void> => {
    const test = createTestBelongingsSection();
    const router = createMemoryRouter(
      [{ path: BELONGINGS_ROUTE, element: <BelongingsSectionScreen /> }],
      { initialEntries: ["/belongings/clothes"] },
    );
    render(
      <ViewModelContainerContext value={test.container}>
        <RouterProvider router={router} />
      </ViewModelContainerContext>,
    );
    act((): void =>
      test.notify({
        b1: { ...belongingDocument, name: "Анорак", category: "outerwear" },
        b2: { ...belongingDocument, name: "Ведмедик", module: "toys", category: "plush" },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: uk.search.open }));
    fireEvent.change(screen.getByRole("searchbox", { name: uk.search.field }), {
      target: { value: "Ана" },
    });

    await act((): Promise<void> => router.navigate("/belongings/toys"));

    screen.getByRole("heading", { level: 1, name: uk.belongings.sections.toys });
    expect(rowNames()).toEqual(["Ведмедик"]);
    expect(screen.queryByRole("searchbox")).toBeNull();
    screen.getByRole("button", { name: uk.search.open });
  });
});
