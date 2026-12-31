import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { ViewModelContainerContext } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import {
  createTestSections,
  CUSTOM_SECTION_ID,
  sectionChangesDocument,
} from "../../viewmodels/__tests__/testSections.ts";
import { SectionsScreen } from "../SectionsScreen.tsx";

const t = uk.catalog;

// jsdom не вміє <dialog>. Як і браузер, підміна під час відкриття ставить фокус на перший елемент
// панелі (хрестик), а під час закриття повертає його туди, де він був, і шле подію close.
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
  this.dispatchEvent(new Event("close"));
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

  it("«Додати категорію» під розгорнутим розділом: назва у фокусі, після запису фокус — на кнопці", (): void => {
    const test = renderScreen("/sections/stocks");
    act((): void => test.load());
    fireEvent.click(screen.getByRole("button", { name: /^Хімія/ }));
    const add = screen.getByRole("button", { name: t.addCategoryTo("Хімія") });
    add.focus();
    fireEvent.click(add);
    const panel = within(screen.getByRole("dialog", { name: t.newCategoryTitle }));
    const name = panel.getByRole("textbox", { name: t.nameLabel });
    expect(document.activeElement).toBe(name);

    fireEvent.change(name, { target: { value: "Басейн" } });
    fireEvent.click(panel.getByRole("button", { name: t.add }));

    expect(test.api.createCategory).toHaveBeenCalledWith(
      "h1",
      expect.objectContaining({ sectionId: "chemicals", name: "Басейн" }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(add);
  });

  it("[⋯] категорії → «Видалити»: «Скасувати» нічого не змінює, підтвердження переносить позиції", (): void => {
    const test = renderScreen("/sections/stocks");
    act((): void => test.load({}, {}, { i1: { module: "chemicals", category: "kitchen" } }));
    fireEvent.click(screen.getByRole("button", { name: /^Хімія/ }));
    const menu = screen.getByRole("button", { name: t.categoryActions("Кухня") });
    const openConfirmation = (): ReturnType<typeof within> => {
      menu.focus();
      fireEvent.click(menu);
      fireEvent.click(
        within(screen.getByRole("dialog", { name: "Кухня" })).getByRole("button", {
          name: t.delete,
        }),
      );
      return within(screen.getByRole("dialog", { name: t.deleteCategoryTitle }));
    };

    const first = openConfirmation();
    first.getByText(t.deleteCategoryQuestion("Кухня", 1, "Інше"));
    const cancel = first.getByRole("button", { name: t.cancel });
    expect(document.activeElement).toBe(cancel);
    fireEvent.click(cancel);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(menu);
    expect(test.api.removeCategory).not.toHaveBeenCalled();

    fireEvent.click(openConfirmation().getByRole("button", { name: t.delete }));
    expect(test.api.removeCategory).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    // Рядок категорії зникне разом з кнопкою, тож фокус — на заголовку екрана.
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: t.title }));
  });

  it("«Вище» кілька разів поспіль: меню відкрите, а неактивна на краю кнопка лишається у фокусі", (): void => {
    const test = renderScreen("/sections/stocks");
    act((): void => test.load());
    const menu = screen.getByRole("button", { name: t.sectionActions("Аптечка") });
    menu.focus();
    fireEvent.click(menu);
    const up = within(screen.getByRole("dialog", { name: "Аптечка" })).getByRole("button", {
      name: t.moveUp,
    });
    up.focus();
    for (const order of [0.5, -1]) {
      fireEvent.click(up);
      act((): void => test.notify("sections", { pharmacy: sectionChangesDocument({ order }) }));
      expect(document.activeElement).toBe(up);
    }
    expect(test.api.setSectionOrders).toHaveBeenCalledTimes(2);
    expect(up.getAttribute("aria-disabled")).toBe("true");
    expect(up.hasAttribute("disabled")).toBe(false);

    fireEvent.click(up);
    expect(test.api.setSectionOrders).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: uk.sheet.close }));
    expect(document.activeElement).toBe(menu);
    const rows = screen.getAllByRole("button", { name: /^(Продукти|Хімія|Аптечка)/ });
    expect(rows[0]?.textContent).toContain("Аптечка");
  });

  it("«Сховати» закриває меню; розділ повертається з «Приховані»; причину для останнього видно", (): void => {
    const test = renderScreen("/sections/stocks");
    act((): void => test.load());
    fireEvent.click(screen.getByRole("button", { name: t.sectionActions("Аптечка") }));
    fireEvent.click(screen.getByRole("button", { name: t.hide }));
    expect(screen.queryByRole("dialog")).toBeNull();
    const hidden = sectionChangesDocument({ hidden: true });
    act((): void => test.notify("sections", { pharmacy: hidden, groceries: hidden }));

    const group = screen.getByRole("button", { name: t.hiddenSections(2) });
    expect(group.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(group);
    fireEvent.click(screen.getByRole("button", { name: t.restoreSection("Аптечка") }));
    expect(test.api.mergeSection).toHaveBeenLastCalledWith(
      "h1",
      "pharmacy",
      { hidden: false },
      "u1",
    );

    fireEvent.click(screen.getByRole("button", { name: t.sectionActions("Хімія") }));
    const hide = screen.getByRole("button", { name: t.hide });
    expect(document.getElementById(hide.getAttribute("aria-describedby") ?? "")?.textContent).toBe(
      t.lastVisible,
    );
    fireEvent.click(hide);
    expect(test.api.mergeSection).toHaveBeenCalledTimes(2);
  });

  it("«Без розділу (N)»: позицію видно й можна видалити після підтвердження", (): void => {
    const test = renderScreen("/sections/stocks");
    act((): void =>
      test.load(
        {},
        {},
        { i1: { name: "Сапа", module: CUSTOM_SECTION_ID, category: "other", status: "ok" } },
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: t.itemsWithoutSection(1) }));
    screen.getByText("Сапа");
    fireEvent.click(screen.getByRole("button", { name: t.deleteItem("Сапа") }));
    const panel = within(screen.getByRole("dialog", { name: t.deleteItemTitle }));
    expect(test.api.deleteItem).not.toHaveBeenCalled();
    fireEvent.click(panel.getByRole("button", { name: t.delete }));

    expect(test.api.deleteItem).toHaveBeenCalledWith("h1", "i1");
    act((): void => test.notify("items", {}));
    expect(screen.queryByRole("button", { name: t.itemsWithoutSection(1) })).toBeNull();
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
