import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { ViewModelContainerContext } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import {
  archivedTripListDocument,
  belongingItemDocument,
  createTestTrip,
  stockItemDocument,
  tripEntryDocument,
  tripListDocument,
} from "../../viewmodels/__tests__/testTrip.ts";
import { TRIP_ROUTE, TRIP_START_PATH } from "../../consts/paths.ts";
import { TripScreen } from "../TripScreen.tsx";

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
  this.dispatchEvent(new Event("close"));
}

function renderScreen(path: string = TRIP_START_PATH): ReturnType<typeof createTestTrip> {
  const test = createTestTrip();
  render(
    <ViewModelContainerContext value={test.container}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={TRIP_ROUTE} element={<TripScreen />} />
        </Routes>
      </MemoryRouter>
    </ViewModelContainerContext>,
  );
  return test;
}

const nameField = (): HTMLElement => screen.getByRole("textbox", { name: uk.trip.nameLabel });

describe("TripScreen", (): void => {
  beforeAll((): void => {
    HTMLDialogElement.prototype.showModal = showModal;
    HTMLDialogElement.prototype.close = close;
  });

  afterEach((): void => {
    localStorage.clear();
  });

  it("без активних списків — «Створити список» і «Відкрити архів (N)»; новий список зі своєю назвою", (): void => {
    const test = renderScreen();
    act((): void => test.load({ a1: archivedTripListDocument("2026-12-01T00:00:00Z") }));
    screen.getByText(uk.trip.emptyMessage);
    screen.getByRole("button", { name: uk.trip.openArchive(1) });

    fireEvent.click(screen.getByRole("button", { name: uk.trip.createList }));
    const panel = within(screen.getByRole("dialog", { name: uk.trip.newList }));
    fireEvent.change(panel.getByRole("textbox", { name: uk.trip.nameLabel }), {
      target: { value: "Карпати" },
    });
    fireEvent.click(panel.getByRole("button", { name: uk.trip.create }));

    expect(test.api.createList).toHaveBeenCalledWith("h1", "new", {
      name: "Карпати",
      archivedAt: null,
      updatedBy: "u1",
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("новий список і перейменування: фокус у полі назви, а після збереження — на кнопці, що відкрила панель", (): void => {
    const test = renderScreen();
    act((): void => test.load({ l1: tripListDocument }));

    const create = screen.getByRole("button", { name: uk.trip.newList });
    create.focus();
    fireEvent.click(create);
    expect(document.activeElement).toBe(nameField());
    fireEvent.change(nameField(), { target: { value: "Карпати" } });
    fireEvent.click(screen.getByRole("button", { name: uk.trip.create }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(create);

    const actions = screen.getByRole("button", { name: uk.trip.listActions });
    actions.focus();
    fireEvent.click(actions);
    fireEvent.click(screen.getByRole("button", { name: uk.trip.rename }));
    expect(document.activeElement).toBe(nameField());
    fireEvent.change(nameField(), { target: { value: "Озеро" } });
    fireEvent.click(screen.getByRole("button", { name: uk.trip.save }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(actions);
  });

  it("вибір архівного списку показує плашку; меню [⋯] видаляє лише після підтвердження", (): void => {
    const test = renderScreen();
    act((): void =>
      test.load(
        {
          l1: tripListDocument,
          a1: archivedTripListDocument("2026-12-01T00:00:00Z", "Гори"),
        },
        { a1_i1: tripEntryDocument("a1", "i1") },
      ),
    );
    const picker = screen.getByRole<HTMLSelectElement>("combobox", { name: uk.trip.listLabel });
    expect(picker.value).toBe("l1");
    expect(screen.queryByText(uk.trip.archivedBanner)).toBeNull();

    fireEvent.change(picker, { target: { value: "a1" } });
    screen.getByText(uk.trip.archivedBanner);

    fireEvent.click(screen.getByRole("button", { name: uk.trip.listActions }));
    const menu = within(screen.getByRole("dialog", { name: "Гори" }));
    expect(menu.queryByRole("button", { name: uk.trip.rename })).toBeNull();
    fireEvent.click(menu.getByRole("button", { name: uk.trip.delete }));
    menu.getByText(uk.trip.deleteQuestion("Гори"));
    expect(test.api.deleteList).not.toHaveBeenCalled();

    fireEvent.click(menu.getByRole("button", { name: uk.trip.delete }));

    expect(test.api.deleteList).toHaveBeenCalledWith("h1", { listId: "a1", entryIds: ["a1_i1"] });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("незібраний список не архівується: дотик показує підказку над кнопкою", (): void => {
    const test = renderScreen();
    act((): void => test.load({ l1: tripListDocument }, { l1_i1: tripEntryDocument("l1", "i1") }));

    fireEvent.click(screen.getByRole("button", { name: uk.trip.listActions }));
    const menu = within(screen.getByRole("dialog", { name: "Море" }));
    const archive = menu.getByRole("button", { name: uk.trip.archive });

    expect(archive.getAttribute("aria-disabled")).toBe("true");
    const hint = menu.getByRole("tooltip", { hidden: true });
    expect(hint.textContent).toBe(uk.trip.archiveHint);
    expect(archive.getAttribute("aria-describedby")).toBe(hint.id);

    // Дотик до неактивної кнопки показує підказку й нічого не архівує.
    fireEvent.click(archive);
    expect(hint.dataset["open"]).toBe("true");
    expect(test.api.archiveList).not.toHaveBeenCalled();
  });

  it("адреса без розділу веде на «В дорогу»: шапка зі списком стоїть над розділом", (): void => {
    const test = renderScreen("/trip");
    act((): void => test.load({ l1: tripListDocument }));

    const picker = screen.getByRole("combobox", { name: uk.trip.listLabel });
    const heading = screen.getByRole("heading", { level: 2, name: uk.trip.sections.road });
    expect(picker.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.title).toBe(uk.trip.documentTitle(uk.trip.sections.road));
  });

  it("розділ запасів: позначка «немає», «Беремо» прибирається лише після «Точно не беремо?»", (): void => {
    const test = renderScreen("/trip/pharmacy");
    act((): void =>
      test.load(
        { l1: tripListDocument },
        { l1_s1: tripEntryDocument("l1", "s1") },
        { s1: stockItemDocument, s2: { ...stockItemDocument, name: "Бинт", status: "ok" } },
      ),
    );
    const table = within(screen.getByRole("table", { name: uk.nav.pharmacy }));
    const plaster = within(table.getByRole("row", { name: /Пластир/ }));
    plaster.getByRole("button", { name: uk.trip.outOfStock });
    expect(
      within(table.getByRole("row", { name: /Бинт/ })).queryByRole("button", {
        name: uk.trip.outOfStock,
      }),
    ).toBeNull();
    expect(table.queryByRole("columnheader", { name: uk.itemTable.quantityLabel })).toBeNull();

    const taking = table.getByRole("button", { name: uk.trip.toggleTaking("Пластир") });
    expect(taking.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(taking);
    const question = within(screen.getByRole("dialog", { name: uk.trip.removeTitle }));
    fireEvent.click(question.getByRole("button", { name: uk.trip.cancel }));
    expect(test.api.deleteEntry).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(taking);
    fireEvent.click(
      within(screen.getByRole("dialog", { name: uk.trip.removeTitle })).getByRole("button", {
        name: uk.trip.remove,
      }),
    );
    expect(test.api.deleteEntry).toHaveBeenCalledWith("h1", "l1_s1");

    const notTaking = table.getByRole("button", { name: uk.trip.toggleTaking("Бинт") });
    expect(notTaking.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(notTaking);
    expect(test.api.setEntries).toHaveBeenCalledWith("h1", [
      expect.objectContaining({ listId: "l1", itemId: "s2", status: "toTake", quantity: 1 }),
    ]);
  });

  it("«Додати в списки» додає позицію в усі відмічені списки одним «Готово»", (): void => {
    const test = renderScreen("/trip/clothes");
    act((): void =>
      test.load(
        {
          l1: { ...tripListDocument, name: "Море" },
          l2: { ...tripListDocument, name: "Гори" },
          l3: { ...tripListDocument, name: "Ліс" },
        },
        { l2_i1: tripEntryDocument("l2", "i1", { status: "packed", quantity: 2 }) },
        { i1: belongingItemDocument },
      ),
    );

    const name = screen.getByRole("button", { name: "Кросівки", description: uk.trip.addToLists });
    expect(name.getAttribute("aria-haspopup")).toBe("dialog");
    fireEvent.click(name);
    const panel = within(screen.getByRole("dialog", { name: uk.trip.addToListsOf("Кросівки") }));
    const existing = panel.getByRole<HTMLInputElement>("checkbox", {
      name: uk.trip.alreadyInList("Гори"),
    });
    expect(existing.checked).toBe(true);
    expect(existing.disabled).toBe(true);
    fireEvent.click(panel.getByRole("checkbox", { name: "Ліс" }));
    fireEvent.click(panel.getByRole("checkbox", { name: "Море" }));
    fireEvent.change(panel.getByRole("textbox", { name: uk.trip.quantityLabel }), {
      target: { value: "3" },
    });
    fireEvent.click(panel.getByRole("button", { name: uk.trip.done }));

    expect(test.api.setEntries).toHaveBeenCalledTimes(1);
    expect(test.api.setEntries).toHaveBeenCalledWith("h1", [
      expect.objectContaining({ listId: "l3", itemId: "i1", status: "toTake", quantity: 3 }),
      expect.objectContaining({ listId: "l1", itemId: "i1", status: "toTake", quantity: 3 }),
    ]);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("позиція вже в усіх активних списках — пояснення без кількості й «Готово»", (): void => {
    const test = renderScreen("/trip/clothes");
    act((): void =>
      test.load(
        { l1: tripListDocument },
        { l1_i1: tripEntryDocument("l1", "i1") },
        { i1: belongingItemDocument },
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Кросівки" }));
    const panel = within(screen.getByRole("dialog", { name: uk.trip.addToListsOf("Кросівки") }));
    panel.getByText(uk.trip.allInLists);
    expect(panel.queryByRole("textbox", { name: uk.trip.quantityLabel })).toBeNull();
    expect(panel.queryByRole("button", { name: uk.trip.done })).toBeNull();
  });

  it("«В дорогу»: чекбокс «у валізі», «Очистити» з підтвердженням і плашка «Усе зібрано»", (): void => {
    const test = renderScreen();
    act((): void =>
      test.load(
        { l1: tripListDocument },
        {
          l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }),
          l1_i2: tripEntryDocument("l1", "i2"),
        },
        { i1: belongingItemDocument, i2: { ...belongingItemDocument, name: "Анорак" } },
      ),
    );
    const table = within(screen.getByRole("table", { name: uk.trip.sections.road }));
    expect(screen.queryByText(uk.trip.allPacked)).toBeNull();

    const anorak = table.getByRole<HTMLInputElement>("checkbox", {
      name: uk.trip.togglePacked("Анорак"),
    });
    expect(anorak.checked).toBe(false);
    fireEvent.click(anorak);
    expect(test.api.updateEntry).toHaveBeenCalledWith("h1", "l1_i2", { status: "packed" }, "u1");

    fireEvent.click(screen.getByRole("button", { name: uk.trip.clear }));
    const clear = within(screen.getByRole("dialog", { name: uk.trip.clearTitle }));
    fireEvent.click(clear.getByRole("button", { name: uk.trip.cancel }));
    expect(test.api.setEntriesStatus).not.toHaveBeenCalled();

    act((): void =>
      test.notify("entries", {
        l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }),
        l1_i2: tripEntryDocument("l1", "i2", { status: "packed" }),
      }),
    );
    screen.getByText(uk.trip.allPacked);
    fireEvent.click(screen.getByRole("button", { name: uk.trip.archiveList }));
    expect(test.api.archiveList).toHaveBeenCalledWith("h1", "l1", "u1", null);
  });

  it("«В дорогу» архівного списку: чекбокси й «Прибрати» неактивні, «Очистити» пояснює", (): void => {
    const test = renderScreen();
    act((): void => {
      test.load(
        { a1: archivedTripListDocument("2026-12-01T00:00:00Z") },
        { a1_i1: tripEntryDocument("a1", "i1", { status: "packed" }) },
      );
      test.selection.select("a1");
    });

    const packed = screen.getByRole<HTMLInputElement>("checkbox", {
      name: uk.trip.togglePacked("Кросівки"),
    });
    expect(packed.checked).toBe(true);
    expect(packed.disabled).toBe(true);
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: uk.trip.removeFromList("Кросівки") })
        .disabled,
    ).toBe(true);
    expect(screen.queryByRole("textbox")).toBeNull();
    const clear = screen.getByRole("button", { name: uk.trip.clear });
    fireEvent.click(clear);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(clear.getAttribute("aria-disabled")).toBe("true");
    const hint = document.getElementById(clear.getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toBe(uk.trip.archivedHint);
    expect(hint?.dataset.open).toBe("true");
  });

  it("«В дорогу»: шестерня відкриває налаштування з чекбоксом «Додавати лише у вибраний список»", (): void => {
    const test = renderScreen();
    act((): void => test.load({ l1: tripListDocument }));

    fireEvent.click(screen.getByRole("button", { name: uk.trip.roadSettingsLabel }));
    const panel = within(screen.getByRole("dialog", { name: uk.trip.roadSettingsTitle }));
    const checkbox = panel.getByRole<HTMLInputElement>("checkbox", {
      name: uk.trip.addOnlyToSelected,
    });
    expect(checkbox.checked).toBe(false);

    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);
    expect(test.selection.state.getState().addOnlyToSelected).toBe(true);
  });

  it("архівний список: кнопка копіювання відкриває діалог із підставленою назвою й копіює список", (): void => {
    const test = renderScreen();
    act((): void => {
      test.load(
        { a1: archivedTripListDocument("2026-12-01T00:00:00Z", "Море") },
        { a1_i1: tripEntryDocument("a1", "i1", { status: "packed", quantity: 2 }) },
        { i1: belongingItemDocument },
      );
      test.selection.select("a1");
    });

    const copyButton = screen.getByRole("button", { name: uk.trip.copyList });
    fireEvent.click(copyButton);
    const panel = within(screen.getByRole("dialog", { name: uk.trip.copyTitle }));
    const input = panel.getByRole<HTMLInputElement>("textbox", { name: uk.trip.nameLabel });
    expect(input.value).toBe(`Море${uk.trip.copySuffix}`);
    expect(document.activeElement).toBe(input);
    const submit = panel.getByRole<HTMLButtonElement>("button", { name: uk.trip.create });
    expect(submit.disabled).toBe(false);

    fireEvent.change(input, { target: { value: "Море 2027" } });
    fireEvent.click(submit);

    expect(test.api.copyList).toHaveBeenCalledWith(
      "h1",
      "new",
      { name: "Море 2027", archivedAt: null, updatedBy: "u1" },
      [{ listId: "new", itemId: "i1", status: "toTake", quantity: 2, updatedBy: "u1" }],
    );
    expect(test.selection.state.getState().listId).toBe("new");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
