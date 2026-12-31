import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, RouterProvider, Routes, createMemoryRouter } from "react-router";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { ViewModelContainerContext } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import {
  belongingDocument,
  createTestBelongingsSection,
  hideCategory,
  patchSection,
} from "../../viewmodels/__tests__/testBelongingsSection.ts";
import { BELONGINGS_ROUTE } from "../../consts/paths.ts";
import { BelongingsSectionScreen } from "../BelongingsSectionScreen.tsx";

// jsdom не вміє <dialog>: відкриття й закриття — лише властивість open.
function showModal(this: HTMLDialogElement): void {
  this.open = true;
}

/** Як у браузері: закриття діалогу шле подію close (на неї Sheet викликає onClose). */
function close(this: HTMLDialogElement): void {
  this.open = false;
  this.dispatchEvent(new Event("close"));
}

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
  beforeAll((): void => {
    HTMLDialogElement.prototype.showModal = showModal;
    HTMLDialogElement.prototype.close = close;
  });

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

  it("порожній розділ пропонує додати першу річ: лише назва й категорія розділу", async (): Promise<void> => {
    const { notify, add } = renderScreen("/belongings/documents");
    act((): void => notify({}));
    screen.getByText(uk.belongings.emptyMessage(uk.belongings.sections.documents));
    expect(screen.queryByRole("table")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: uk.belongings.addFirst }));
    const panel = screen.getByRole("dialog", { name: uk.belongings.addOpen });
    expect(panel).toHaveProperty("open", true);
    const form = within(panel);
    // У документів — лише назва й категорія: без номерів, файлів, статусу й кількості (REQ-BEL-05).
    expect(form.getAllByRole("textbox")).toHaveLength(1);
    expect(form.getAllByRole("combobox")).toHaveLength(1);
    const category = form.getByRole<HTMLSelectElement>("combobox", {
      name: uk.itemTable.categoryLabel,
    });
    expect(Array.from(category.options, (option): string => option.value)).toEqual([
      "identity",
      "insurance",
      "tickets",
      "cards",
      "other",
    ]);

    fireEvent.change(form.getByRole("textbox", { name: uk.itemTable.nameLabel }), {
      target: { value: "Паспорт Олі" },
    });
    fireEvent.change(category, { target: { value: "cards" } });
    await act(async (): Promise<void> => {
      fireEvent.click(form.getByRole("button", { name: uk.belongings.add }));
      await Promise.resolve();
    });

    expect(add).toHaveBeenCalledWith("h1", {
      name: "Паспорт Олі",
      module: "documents",
      category: "cards",
      updatedBy: "u1",
    });
    form.getByText(uk.belongings.addSucceeded("Паспорт Олі"));
  });

  it("дотик до назви відкриває картку; видалення — лише після підтвердження", (): void => {
    const { notify, deleteItem } = renderScreen("/belongings/clothes");
    act((): void => notify({ b1: { ...belongingDocument, name: "Кросівки" } }));

    fireEvent.click(screen.getByRole("button", { name: "Кросівки" }));
    const card = within(screen.getByRole("dialog", { name: uk.belongings.editorTitle }));
    expect(
      card.getByRole<HTMLInputElement>("textbox", { name: uk.itemTable.nameLabel }).value,
    ).toBe("Кросівки");

    fireEvent.click(card.getByRole("button", { name: uk.itemEditor.delete }));
    card.getByText(uk.belongings.deleteQuestion("Кросівки"));
    expect(deleteItem).not.toHaveBeenCalled();

    fireEvent.click(card.getByRole("button", { name: uk.itemEditor.confirmDelete }));

    expect(deleteItem).toHaveBeenCalledWith("h1", "b1");
    expect(screen.queryByRole("dialog", { name: uk.belongings.editorTitle })).toBeNull();
  });

  it("каталог дізнався про категорію, поки картка відкрита: список показує її, назва пишеться без категорії", (): void => {
    const { notify, updateItem, setSections, catalog } = renderScreen("/belongings/clothes");
    const loaded = catalog.getState().sections.belongings;
    act((): void => {
      setSections(hideCategory("clothes", "sport"));
      notify({ b1: { ...belongingDocument, category: "sport" } });
    });
    fireEvent.click(screen.getByRole("button", { name: "Кросівки" }));
    const card = within(screen.getByRole("dialog", { name: uk.belongings.editorTitle }));
    const category = card.getByRole<HTMLSelectElement>("combobox", {
      name: uk.itemTable.categoryLabel,
    });
    expect(category.value).toBe("other");

    act((): void => setSections((): typeof loaded => loaded));
    expect(category.value).toBe("sport");
    const save = card.getByRole<HTMLButtonElement>("button", { name: uk.itemEditor.save });
    expect(save.disabled).toBe(true);
    fireEvent.change(card.getByRole("textbox", { name: uk.itemTable.nameLabel }), {
      target: { value: "Кеди" },
    });
    fireEvent.click(save);

    expect(updateItem).toHaveBeenCalledExactlyOnceWith("h1", "b1", { name: "Кеди" }, "u1");
  });

  it("категорію сховали, поки картка відкрита: показано «Інше», назва пишеться без категорії", (): void => {
    const { notify, setSections, updateItem } = renderScreen("/belongings/clothes");
    act((): void => notify({ b1: { ...belongingDocument, name: "Кросівки", category: "shoes" } }));
    fireEvent.click(screen.getByRole("button", { name: "Кросівки" }));
    act((): void => setSections(hideCategory("clothes", "shoes")));

    expect(
      screen.getByRole<HTMLSelectElement>("combobox", { name: uk.itemTable.categoryLabel }).value,
    ).toBe("other");
    fireEvent.change(screen.getByRole("textbox", { name: uk.itemTable.nameLabel }), {
      target: { value: "Кеди" },
    });
    fireEvent.click(screen.getByRole("button", { name: uk.itemEditor.save }));

    expect(updateItem).toHaveBeenCalledExactlyOnceWith("h1", "b1", { name: "Кеди" }, "u1");
  });

  it("вибрану у формі категорію видалили: показано «Інше», і річ додається в «Інше»", async (): Promise<void> => {
    const { notify, setSections, add } = renderScreen("/belongings/clothes");
    act((): void => notify({}));
    fireEvent.click(screen.getByRole("button", { name: uk.belongings.addFirst }));
    const form = within(screen.getByRole("dialog", { name: uk.belongings.addOpen }));
    const category = form.getByRole<HTMLSelectElement>("combobox", {
      name: uk.itemTable.categoryLabel,
    });
    fireEvent.change(category, { target: { value: "sport" } });
    expect(category.value).toBe("sport");

    act((): void => setSections(hideCategory("clothes", "sport")));

    expect(category.value).toBe("other");
    fireEvent.change(form.getByRole("textbox", { name: uk.itemTable.nameLabel }), {
      target: { value: "М'яч" },
    });
    fireEvent.click(form.getByRole("button", { name: uk.belongings.add }));

    expect(add.mock.calls[0]?.[1]).toMatchObject({ name: "М'яч", category: "other" });
    await form.findByText(uk.belongings.addSucceeded("М'яч"));
  });

  it("типову категорію видалили, поки форма відкрита: теж «Інше»", (): void => {
    const { notify, setSections } = renderScreen("/belongings/clothes");
    act((): void => notify({}));
    fireEvent.click(screen.getByRole("button", { name: uk.belongings.addFirst }));
    const category = screen.getByRole<HTMLSelectElement>("combobox", {
      name: uk.itemTable.categoryLabel,
    });
    expect(category.value).toBe("outerwear");

    act((): void => setSections(hideCategory("clothes", "outerwear")));

    expect(category.value).toBe("other");
  });

  it("відкритий розділ приховали — перехід на перший видимий; приховано всі — пояснення", (): void => {
    const { setSections } = renderScreen("/belongings/clothes");

    act((): void => setSections(patchSection("clothes", { hidden: true })));
    screen.getByRole("heading", { level: 1, name: uk.belongings.sections.hygiene });

    act((): void =>
      setSections((sections): typeof sections =>
        sections.map((section): (typeof sections)[number] => ({ ...section, hidden: true })),
      ),
    );
    screen.getByText(uk.belongings.noSections);
    expect(screen.queryByRole("button", { name: uk.belongings.addOpen })).toBeNull();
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
