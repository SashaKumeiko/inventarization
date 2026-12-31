import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { ViewModelContainerContext } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import type { CatalogSection } from "../../../catalog/index.ts";
import {
  createTestShoppingList,
  itemDocument,
} from "../../viewmodels/__tests__/testShoppingList.ts";
import { ShoppingListScreen } from "../ShoppingListScreen.tsx";

// jsdom не вміє <dialog>: відкриття й закриття — лише властивість open.
function showModal(this: HTMLDialogElement): void {
  this.open = true;
}

/** Рядок таблиці за назвою позиції. */
const row = (name: string): HTMLElement | null =>
  screen.getByRole("rowheader", { name }).closest("tr");

describe("ShoppingListScreen", (): void => {
  beforeAll((): void => {
    HTMLDialogElement.prototype.showModal = showModal;
  });

  afterEach((): void => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("«Відмітити всі» позначає лише ще не відмічені позиції", (): void => {
    const test = createTestShoppingList();
    render(
      <ViewModelContainerContext value={test.container}>
        <ShoppingListScreen />
      </ViewModelContainerContext>,
    );
    act((): void => test.notify({ i1: { ...itemDocument, inCart: true }, i2: itemDocument }));
    fireEvent.click(screen.getByRole("button", { name: uk.shopping.markAll }));
    expect(test.setInCart).toHaveBeenCalledExactlyOnceWith("h1", "i2", true, "u1", 1);
    act((): void =>
      test.notify({ i1: { ...itemDocument, inCart: true }, i2: { ...itemDocument, inCart: true } }),
    );
    fireEvent.click(screen.getByRole("button", { name: uk.shopping.unmarkAll }));
    expect(test.setInCart).toHaveBeenCalledWith("h1", "i1", false, "u1");
    expect(test.setInCart).toHaveBeenCalledWith("h1", "i2", false, "u1");
    test.store.reset();
  });

  it("категорію сховали, поки картка відкрита: показано «Інше», назва пишеться без категорії", (): void => {
    const test = createTestShoppingList();
    render(
      <ViewModelContainerContext value={test.container}>
        <ShoppingListScreen />
      </ViewModelContainerContext>,
    );
    act((): void => test.notify({ i1: { ...itemDocument, category: "kitchen" } }));
    fireEvent.click(screen.getByRole("button", { name: "Порошок" }));
    act((): void =>
      test.setSections((sections): readonly CatalogSection[] =>
        sections.map((section): CatalogSection => ({
          ...section,
          categories: section.categories.filter(({ id }): boolean => id !== "kitchen"),
        })),
      ),
    );

    expect(
      screen.getByRole<HTMLSelectElement>("combobox", { name: uk.itemTable.categoryLabel }).value,
    ).toBe("other");
    fireEvent.change(screen.getByRole("textbox", { name: uk.itemTable.nameLabel }), {
      target: { value: "Гель" },
    });
    fireEvent.click(screen.getByRole("button", { name: uk.itemEditor.save }));

    expect(test.updateItem).toHaveBeenCalledExactlyOnceWith("h1", "i1", { name: "Гель" }, "u1");
    test.store.reset();
  });

  it("чекбокс позначає позицію, а кнопка завершує покупки", (): void => {
    const test = createTestShoppingList();
    render(
      <ViewModelContainerContext value={test.container}>
        <ShoppingListScreen />
      </ViewModelContainerContext>,
    );
    act((): void => test.notify({ i1: itemDocument }));
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: uk.shopping.finish(0) }).disabled,
    ).toBe(true);
    fireEvent.click(screen.getByRole("checkbox", { name: uk.shopping.cartToggle("Порошок") }));
    expect(test.setInCart).toHaveBeenCalledExactlyOnceWith("h1", "i1", true, "u1", 1);
    act((): void => test.notify({ i1: { ...itemDocument, inCart: true } }));
    fireEvent.click(screen.getByRole("button", { name: uk.shopping.finish(1) }));
    expect(test.finishShopping).toHaveBeenCalledExactlyOnceWith(
      "h1",
      [{ id: "i1", quantity: 0 }],
      "u1",
    );
    test.store.reset();
  });

  it("пошук: розгортається з фокусом, підсвічує збіги, хрестик згортає", (): void => {
    vi.spyOn(window, "scrollBy").mockImplementation((): void => {});
    const test = createTestShoppingList();
    render(
      <ViewModelContainerContext value={test.container}>
        <ShoppingListScreen />
      </ViewModelContainerContext>,
    );
    act((): void =>
      test.notify({
        i1: { ...itemDocument, name: "Порошок" },
        i2: { ...itemDocument, name: "Мило" },
        i3: { ...itemDocument, name: "Гель-порошок" },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: uk.search.open }));
    const field = screen.getByRole("searchbox", { name: uk.search.field });
    expect(document.activeElement).toBe(field);
    expect(screen.queryByRole("heading", { name: uk.shopping.title })).toBeNull();

    fireEvent.change(field, { target: { value: "порош" } });
    expect(row("Гель-порошок")?.dataset.match).toBe("current");
    expect(row("Порошок")?.dataset.match).toBe("other");
    expect(row("Мило")?.dataset.match).toBeUndefined();
    expect(screen.getByText(uk.search.counter(1, 2))).toBeTruthy();

    fireEvent.keyDown(field, { key: "Enter" });
    expect(row("Порошок")?.dataset.match).toBe("current");
    expect(screen.getByText(uk.search.counter(2, 2))).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: uk.search.next }));
    expect(row("Гель-порошок")?.dataset.match).toBe("current");

    fireEvent.change(field, { target: { value: "мило" } });
    expect(screen.queryByRole("button", { name: uk.search.next })).toBeNull();
    fireEvent.change(field, { target: { value: "шампунь" } });
    expect(screen.getByRole("status").textContent).toBe(uk.search.noMatches);
    expect(screen.getAllByRole("row")).toHaveLength(4);

    fireEvent.click(screen.getByRole("button", { name: uk.search.clear }));
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("heading", { name: uk.shopping.title })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: uk.search.open }));
    expect(document.querySelector("[data-match]")).toBeNull();
    test.store.reset();
  });

  it("пошук: Escape очищає й згортає поле", (): void => {
    const test = createTestShoppingList();
    render(
      <ViewModelContainerContext value={test.container}>
        <ShoppingListScreen />
      </ViewModelContainerContext>,
    );
    act((): void => test.notify({ i1: itemDocument }));
    fireEvent.click(screen.getByRole("button", { name: uk.search.open }));
    const field = screen.getByRole("searchbox", { name: uk.search.field });
    fireEvent.change(field, { target: { value: "порошок" } });
    fireEvent.keyDown(field, { key: "Escape" });
    expect(screen.queryByRole("searchbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: uk.search.open }));
    expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("");
    test.store.reset();
  });

  it("пошук: хрестик при порожньому полі не віддає йому фокус і повертає його на кнопку", (): void => {
    const test = createTestShoppingList();
    render(
      <ViewModelContainerContext value={test.container}>
        <ShoppingListScreen />
      </ViewModelContainerContext>,
    );
    act((): void => test.notify({ i1: itemDocument }));
    fireEvent.click(screen.getByRole("button", { name: uk.search.open }));
    const clear = screen.getByRole("button", { name: uk.search.clear });
    // false — обробник скасував mousedown: фокус лишається в полі, blur не згортає пошук до click.
    expect(fireEvent.mouseDown(clear)).toBe(false);
    expect(screen.getByRole("searchbox")).toBeTruthy();
    fireEvent.click(clear);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: uk.search.open }));
    test.store.reset();
  });

  it("пошук: порожнє поле згортається, коли втратило фокус; із запитом — ні", (): void => {
    const test = createTestShoppingList();
    render(
      <ViewModelContainerContext value={test.container}>
        <ShoppingListScreen />
      </ViewModelContainerContext>,
    );
    act((): void => test.notify({ i1: itemDocument }));
    fireEvent.click(screen.getByRole("button", { name: uk.search.open }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "порошок" } });
    fireEvent.blur(screen.getByRole("searchbox"));
    expect(screen.getByRole("searchbox")).toBeTruthy();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
    fireEvent.blur(screen.getByRole("searchbox"));
    expect(screen.queryByRole("searchbox")).toBeNull();
    test.store.reset();
  });
});
