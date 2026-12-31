import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { ViewModelContainerContext } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { createTestSections } from "../../viewmodels/__tests__/testSections.ts";
import { SectionsScreen } from "../SectionsScreen.tsx";

const t = uk.catalog;

// jsdom не вміє <dialog>. Як і браузер, підміна під час відкриття ставить фокус на перший елемент
// панелі (хрестик), а під час закриття повертає його туди, де він був.
let opener: Element | null = null;
function showModal(this: HTMLDialogElement): void {
  opener = document.activeElement;
  this.open = true;
  this.querySelector<HTMLElement>("button, input")?.focus();
}
function close(this: HTMLDialogElement): void {
  this.open = false;
  if (opener instanceof HTMLElement) {
    opener.focus();
  }
}

function renderScreen(path: string): ReturnType<typeof createTestSections> {
  const test = createTestSections();
  render(
    <ViewModelContainerContext value={test.container}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/sections/:page?" element={<SectionsScreen />} />
        </Routes>
      </MemoryRouter>
    </ViewModelContainerContext>,
  );
  return test;
}

describe("SectionsScreen", (): void => {
  beforeAll((): void => {
    HTMLDialogElement.prototype.showModal = showModal;
    HTMLDialogElement.prototype.close = close;
  });

  afterEach((): void => {
    vi.restoreAllMocks();
  });

  it("поки каталог завантажується, «Новий розділ» неактивна; дотик до розділу показує його категорії", (): void => {
    const test = renderScreen("/sections");
    const create = screen.getByRole<HTMLButtonElement>("button", { name: t.newSection });
    expect(create.disabled).toBe(true);

    act((): void =>
      test.load({}, {}, { i1: { module: "pharmacy", category: "vitamins", status: "ok" } }),
    );
    expect(create.disabled).toBe(false);
    const toggle = screen.getByRole("button", { name: /^Аптечка/ });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText(t.itemCount(1))?.closest("ul")?.hidden).toBe(true);

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(t.itemCount(1)).closest("ul")?.hidden).toBe(false);

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });

  it("перемикач «Запаси | Речі» змінює дерево й позначає вибране", (): void => {
    const test = renderScreen("/sections");
    act((): void => test.load());
    const pages = within(screen.getByRole("navigation", { name: t.pagesLabel }));
    const belongings = pages.getByRole("link", { name: uk.menu.belongings });
    expect(belongings.getAttribute("aria-current")).toBeNull();

    fireEvent.click(belongings);

    expect(belongings.getAttribute("aria-current")).toBe("page");
    screen.getByRole("button", { name: /^Іграшки/ });
    expect(screen.queryByRole("button", { name: /^Аптечка/ })).toBeNull();
  });

  it("новий розділ: порожня назва — помилка біля поля, іконка — за назвою для читача екрана", (): void => {
    const test = renderScreen("/sections/belongings");
    act((): void => test.load());
    const create = screen.getByRole("button", { name: t.newSection });
    create.focus();
    fireEvent.click(create);
    const panel = within(screen.getByRole("dialog", { name: t.newSection }));
    const name = panel.getByRole("textbox", { name: t.nameLabel });
    expect(document.activeElement).toBe(name);

    fireEvent.click(panel.getByRole("button", { name: t.create }));
    expect(panel.getByRole("alert").textContent).toBe(t.nameRequired);
    expect(name.getAttribute("aria-invalid")).toBe("true");
    const errorId = name.getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(errorId)?.textContent).toBe(t.nameRequired);

    fireEvent.change(name, { target: { value: "Дача" } });
    expect(panel.queryByRole("alert")).toBeNull();
    const sprout = panel.getByRole<HTMLInputElement>("radio", { name: t.icons.sprout });
    fireEvent.click(sprout);
    expect(sprout.checked).toBe(true);
    fireEvent.click(panel.getByRole("button", { name: t.create }));

    expect(test.api.createSection).toHaveBeenCalledWith("h1", {
      page: "belongings",
      name: "Дача",
      icon: "sprout",
      order: 6,
      updatedBy: "u1",
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(create);
  });

  it("[⋯] → «Редагувати» перейменовує вбудований розділ; без змін «Зберегти» неактивна", (): void => {
    const test = renderScreen("/sections/stocks");
    act((): void => test.load());
    fireEvent.click(screen.getByRole("button", { name: t.sectionActions("Аптечка") }));
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Аптечка" })).getByRole("button", {
        name: t.edit,
      }),
    );
    const panel = within(screen.getByRole("dialog", { name: t.editTitle }));
    expect(document.activeElement).toBe(panel.getByRole("textbox"));
    const save = panel.getByRole<HTMLButtonElement>("button", { name: t.save });
    expect(save.disabled).toBe(true);
    expect(
      panel.getByRole<HTMLInputElement>("radio", { name: t.icons["heart-pulse"] }).checked,
    ).toBe(true);

    fireEvent.change(panel.getByRole("textbox"), { target: { value: "Ліки" } });
    fireEvent.click(save);

    expect(test.api.mergeSection).toHaveBeenCalledWith("h1", "pharmacy", { name: "Ліки" }, "u1");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("каталог не завантажився — повідомлення, а «Спробувати ще» завантажує знову", async (): Promise<void> => {
    vi.spyOn(console, "error").mockImplementation((): void => {});
    const test = renderScreen("/sections");
    await act((): Promise<void> => test.failTwice("sections"));
    const alert = screen.getByRole("alert");
    within(alert).getByText(t.loadFailed);

    fireEvent.click(within(alert).getByRole("button", { name: t.retry }));
    act((): void => test.load());

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: t.newSection }).disabled).toBe(
      false,
    );
  });

  it("сервер відхилив запис — повідомлення", async (): Promise<void> => {
    vi.spyOn(console, "error").mockImplementation((): void => {});
    const test = renderScreen("/sections");
    act((): void => test.load());
    test.api.createSection.mockRejectedValueOnce({ code: "permission-denied" });

    act((): void => void test.store.createSection("stocks", { name: "Дача", icon: "sprout" }));

    expect((await screen.findByRole("alert")).textContent).toBe(t.writeFailed);
  });
});
