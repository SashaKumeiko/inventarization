import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { ViewModelContainerContext } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import {
  createTestChemicalsList,
  itemDocument,
} from "../../viewmodels/__tests__/testChemicalsList.ts";
import { ChemicalsListScreen } from "../ChemicalsListScreen.tsx";

// jsdom не вміє <dialog>: відкриття й закриття — лише властивість open.
function showModal(this: HTMLDialogElement): void {
  this.open = true;
}

function close(this: HTMLDialogElement): void {
  this.open = false;
}

/** «Закрити» внизу форми додавання: хрестик у верхньому рядку має той самий підпис і йде першим. */
function closeButton(panel: HTMLElement): HTMLElement {
  const button = within(panel).getAllByRole("button", { name: uk.sheet.close }).at(-1);
  if (!button) throw new Error("Кнопку «Закрити» не знайдено");
  return button;
}

/** Рядок таблиці за назвою позиції. */
function row(name: string): HTMLElement | null {
  return screen.getByRole("rowheader", { name }).closest("tr");
}

function renderScreen(): ReturnType<typeof createTestChemicalsList> {
  const test = createTestChemicalsList();
  render(
    <ViewModelContainerContext value={test.container}>
      <ChemicalsListScreen />
    </ViewModelContainerContext>,
  );
  return test;
}

describe("ChemicalsListScreen", (): void => {
  beforeAll((): void => {
    HTMLDialogElement.prototype.showModal = showModal;
    HTMLDialogElement.prototype.close = close;
  });

  afterEach((): void => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("редагує кількість у таблиці та показує помилку для некоректного значення", (): void => {
    const { notify, vm, updateItem } = renderScreen();
    act((): void => {
      notify({ i1: { ...itemDocument, quantity: 2 } });
      vm.toggleQuantity();
    });
    const input = screen.getByRole<HTMLInputElement>("textbox", {
      name: `${uk.itemTable.quantityLabel} — Порошок`,
    });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "0,5" } });
    fireEvent.blur(input);
    expect(updateItem).toHaveBeenCalledWith("h1", "i1", { quantity: 0.5 }, "u1");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "-1" } });
    fireEvent.blur(input);
    screen.getByText(uk.itemEditor.quantityInvalid);
    expect(updateItem).toHaveBeenCalledTimes(1);
  });

  it("«+» відкриває панель; кнопка показує лоадер, після успіху — підтвердження й порожнє поле", async (): Promise<void> => {
    let resolveAdd: (() => void) | undefined;
    const { add } = renderScreen();
    add.mockReturnValueOnce(
      new Promise<void>((resolve): void => {
        resolveAdd = resolve;
      }),
    );
    screen.getByText(uk.chemicals.loading);
    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.addOpen }));
    const panel = screen.getByRole("dialog", { name: uk.chemicals.addOpen });
    expect(panel).toHaveProperty("open", true);
    const name = screen.getByRole<HTMLInputElement>("textbox", { name: uk.itemTable.nameLabel });
    const submit = screen.getByRole<HTMLButtonElement>("button", { name: uk.chemicals.add });

    fireEvent.change(name, { target: { value: "Мило" } });
    fireEvent.change(screen.getByRole("combobox", { name: uk.itemTable.categoryLabel }), {
      target: { value: "bathroom" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: uk.itemTable.statusLabel }), {
      target: { value: "urgent" },
    });
    fireEvent.click(submit);

    expect(add.mock.calls[0]?.[1]).toMatchObject({
      name: "Мило",
      category: "bathroom",
      status: "urgent",
    });
    expect(submit.disabled).toBe(true);
    expect(submit.getAttribute("aria-busy")).toBe("true");

    await act(async (): Promise<void> => {
      resolveAdd?.();
      await Promise.resolve();
    });

    await waitFor((): void => {
      expect(submit.getAttribute("aria-busy")).toBe("false");
      expect(name.value).toBe("");
    });
    expect(submit.disabled).toBe(true);
    screen.getByText(uk.chemicals.addSucceeded("Мило"));
    expect(document.activeElement).toBe(name);

    fireEvent.click(closeButton(panel));
    expect(panel).toHaveProperty("open", false);
    expect(screen.queryByText(uk.chemicals.addSucceeded("Мило"))).toBeNull();
  });

  it("«Додати» неактивна без назви; хрестик у верхньому рядку закриває панель", (): void => {
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.addOpen }));
    const panel = screen.getByRole("dialog", { name: uk.chemicals.addOpen });
    const add = within(panel).getByRole<HTMLButtonElement>("button", { name: uk.chemicals.add });
    expect(add.disabled).toBe(true);
    fireEvent.change(within(panel).getByRole("textbox", { name: uk.itemTable.nameLabel }), {
      target: { value: "  " },
    });
    expect(add.disabled).toBe(true);
    fireEvent.change(within(panel).getByRole("textbox", { name: uk.itemTable.nameLabel }), {
      target: { value: "Мило" },
    });
    expect(add.disabled).toBe(false);
    const [cross] = within(panel).getAllByRole("button", { name: uk.sheet.close });

    if (cross) fireEvent.click(cross);
    expect(panel).toHaveProperty("open", false);
  });

  it("після успішного додавання кількість знову 1, решта полів лишається", async (): Promise<void> => {
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.addOpen }));
    const panel = within(screen.getByRole("dialog", { name: uk.chemicals.addOpen }));
    const quantity = panel.getByRole<HTMLInputElement>("textbox", {
      name: uk.itemTable.quantityLabel,
    });
    const category = panel.getByRole<HTMLSelectElement>("combobox", {
      name: uk.itemTable.categoryLabel,
    });
    expect(quantity.value).toBe("1");

    fireEvent.change(panel.getByRole("textbox", { name: uk.itemTable.nameLabel }), {
      target: { value: "Мило" },
    });
    fireEvent.change(quantity, { target: { value: "3" } });
    fireEvent.change(category, { target: { value: "bathroom" } });
    fireEvent.click(panel.getByRole("button", { name: uk.chemicals.add }));

    await waitFor((): void => {
      expect(quantity.value).toBe("1");
    });
    expect(category.value).toBe("bathroom");
  });

  it("повторне відкриття панелі очищає попередню назву та спінер", (): void => {
    const { add } = renderScreen();
    add.mockReturnValueOnce(new Promise<void>((): void => {}));
    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.addOpen }));
    const firstInput = screen.getByRole<HTMLInputElement>("textbox", {
      name: uk.itemTable.nameLabel,
    });
    fireEvent.change(firstInput, { target: { value: "Яблука" } });
    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.add }));

    expect(screen.getByRole<HTMLButtonElement>("button", { name: uk.chemicals.add }).disabled).toBe(
      true,
    );

    fireEvent.click(closeButton(screen.getByRole("dialog", { name: uk.chemicals.addOpen })));
    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.addOpen }));

    const nextInput = screen.getByRole<HTMLInputElement>("textbox", {
      name: uk.itemTable.nameLabel,
    });
    expect(nextInput.value).toBe("");
    expect(
      screen
        .getByRole<HTMLButtonElement>("button", { name: uk.chemicals.add })
        .getAttribute("aria-busy"),
    ).toBe("false");
    expect(screen.queryByText(uk.chemicals.addSucceeded("Яблука"))).toBeNull();
  });

  it("у разі відмови сервера помилку видно в панелі й назва лишається в полі", async (): Promise<void> => {
    const { add } = renderScreen();
    add.mockRejectedValueOnce({ code: "permission-denied" });
    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.addOpen }));
    const name = screen.getByRole<HTMLInputElement>("textbox", { name: uk.itemTable.nameLabel });

    fireEvent.change(name, { target: { value: "Мило" } });
    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.add }));

    await waitFor((): void => {
      const alerts = screen.getAllByRole("alert");
      expect(alerts.some((el): boolean => el.textContent === uk.chemicals.addFailed("Мило"))).toBe(
        true,
      );
    });
    expect(name.value).toBe("Мило");
    expect(screen.queryByText(uk.chemicals.addSucceeded("Мило"))).toBeNull();
  });

  it("порожній стан відкриває панель додавання, а з першою позицією з'являється таблиця", (): void => {
    const { notify } = renderScreen();
    act((): void => notify({}));

    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.addFirst }));
    expect(screen.getByRole("dialog", { name: uk.chemicals.addOpen })).toHaveProperty("open", true);

    act((): void => notify({ i1: itemDocument }));
    screen.getByRole("table", { name: uk.chemicals.title });
    screen.getByRole("rowheader", { name: "Порошок" });
    screen.getByRole("columnheader", { name: uk.itemTable.categoryLabel });
  });

  it("картка редагує позицію та просить підтвердження перед видаленням", (): void => {
    const { notify, updateItem, deleteItem } = renderScreen();
    act((): void => notify({ i1: itemDocument }));
    fireEvent.click(screen.getByRole("button", { name: "Порошок" }));
    const dialog = screen.getByRole("dialog", { name: uk.itemEditor.title });
    expect(dialog).toHaveProperty("open", true);
    fireEvent.change(screen.getByRole("textbox", { name: uk.itemTable.nameLabel }), {
      target: { value: "Мило" },
    });
    fireEvent.click(screen.getByRole("button", { name: uk.itemEditor.save }));
    expect(updateItem).toHaveBeenCalledWith("h1", "i1", { name: "Мило" }, "u1");

    fireEvent.click(screen.getByRole("button", { name: "Порошок" }));
    fireEvent.click(screen.getByRole("button", { name: uk.itemEditor.delete }));
    screen.getByText(uk.itemEditor.deleteQuestion);
    expect(deleteItem).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: uk.itemEditor.confirmDelete }));
    expect(deleteItem).toHaveBeenCalledWith("h1", "i1");
  });

  it("перемикає чекбокси колонок у налаштуваннях таблиці", (): void => {
    const { notify } = renderScreen();
    act((): void => notify({ i1: itemDocument }));
    fireEvent.click(screen.getByRole("button", { name: uk.itemTable.settingsOpen }));
    const category = screen.getByRole<HTMLInputElement>("checkbox", {
      name: uk.itemTable.categoryLabel,
    });
    const priority = screen.getByRole<HTMLInputElement>("checkbox", {
      name: uk.priority.label,
    });
    const quantity = screen.getByRole<HTMLInputElement>("checkbox", {
      name: uk.itemTable.quantityLabel,
    });

    expect(category.checked).toBe(true);
    expect(priority.checked).toBe(false);
    expect(quantity.checked).toBe(false);

    fireEvent.click(category);
    fireEvent.click(priority);
    fireEvent.click(quantity);

    expect(category.checked).toBe(false);
    expect(priority.checked).toBe(true);
    expect(quantity.checked).toBe(true);

    fireEvent.click(priority);
    fireEvent.click(quantity);

    expect(priority.checked).toBe(false);
    expect(quantity.checked).toBe(false);
  });

  it("дотик до статусу перемикає його на наступний", (): void => {
    const { notify, setStatus } = renderScreen();
    act((): void => notify({ i1: itemDocument }));

    fireEvent.click(screen.getByRole("button", { name: "Порошок: Є. Змінити на «Мало»" }));

    expect(setStatus).toHaveBeenCalledExactlyOnceWith("h1", "i1", "low", "u1");
  });

  it("перемикає «Немає» на «Є»", (): void => {
    const { notify, setStatus } = renderScreen();
    act((): void => notify({ i1: { ...itemDocument, status: "urgent", quantity: 0 } }));
    fireEvent.click(screen.getByRole("button", { name: "Порошок: Немає. Змінити на «Є»" }));
    expect(setStatus).toHaveBeenCalledExactlyOnceWith("h1", "i1", "ok", "u1");
  });

  it("дотик до заголовка сортує за стовпцем, повторний — міняє напрям", (): void => {
    const { notify } = renderScreen();
    act((): void => notify({ i1: itemDocument }));
    const header = screen.getByRole("columnheader", { name: uk.itemTable.nameLabel });
    const button = screen.getByRole("button", { name: uk.itemTable.nameLabel });
    expect(header.getAttribute("aria-sort")).toBeNull();

    fireEvent.click(button);
    expect(header.getAttribute("aria-sort")).toBe("ascending");

    fireEvent.click(button);
    expect(header.getAttribute("aria-sort")).toBe("descending");
  });

  it("«Сортувати» з'являється після зміни статусу, сортує й зникає", (): void => {
    const { notify } = renderScreen();
    const i2 = { ...itemDocument, name: "Мило", status: "low" };
    act((): void => notify({ i1: itemDocument, i2 }));
    expect(screen.queryByRole("button", { name: uk.chemicals.sort })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^Порошок:/ }));
    act((): void => notify({ i1: { ...itemDocument, status: "urgent" }, i2 }));
    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.sort }));

    const names = screen.getAllByRole("rowheader").map((cell): string | null => cell.textContent);
    expect(names).toEqual(["Порошок", "Мило"]);
    expect(screen.queryByRole("button", { name: uk.chemicals.sort })).toBeNull();
  });

  it("пошук: розгортається замість шапки, підсвічує збіг, хрестик згортає", (): void => {
    vi.spyOn(window, "scrollBy").mockImplementation((): void => {});
    const { notify } = renderScreen();
    act((): void =>
      notify({
        i1: { ...itemDocument, name: "Порошок" },
        i2: { ...itemDocument, name: "Мило" },
      }),
    );
    const header = screen.getByRole("heading", { name: uk.chemicals.title }).closest("header");
    expect(header?.dataset.searching).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: uk.search.open }));
    const field = screen.getByRole("searchbox", { name: uk.search.field });
    expect(document.activeElement).toBe(field);
    expect(screen.queryByRole("heading", { name: uk.chemicals.title })).toBeNull();
    expect(screen.queryByRole("button", { name: uk.chemicals.addOpen })).toBeNull();
    expect(field.closest("header")?.dataset.searching).toBe("true");

    fireEvent.change(field, { target: { value: "мил" } });
    expect(row("Мило")?.dataset.match).toBe("current");
    expect(row("Порошок")?.dataset.match).toBeUndefined();

    fireEvent.click(screen.getByRole("button", { name: uk.search.clear }));
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("heading", { name: uk.chemicals.title })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: uk.search.open }));
    expect(document.querySelector("[data-match]")).toBeNull();
  });
});
