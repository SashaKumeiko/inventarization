import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { ViewModelContainerContext } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import {
  archivedTripListDocument,
  createTestTrip,
  tripEntryDocument,
  tripListDocument,
} from "../../viewmodels/__tests__/testTrip.ts";
import { TripScreen } from "../TripScreen.tsx";

// jsdom не вміє <dialog>: відкриття й закриття — лише властивість open.
function showModal(this: HTMLDialogElement): void {
  this.open = true;
}

function close(this: HTMLDialogElement): void {
  this.open = false;
  this.dispatchEvent(new Event("close"));
}

function renderScreen(): ReturnType<typeof createTestTrip> {
  const test = createTestTrip();
  render(
    <ViewModelContainerContext value={test.container}>
      <TripScreen />
    </ViewModelContainerContext>,
  );
  return test;
}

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
});
