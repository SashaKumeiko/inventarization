import { afterEach, describe, expect, it } from "vitest";
import { TripSelectionStore } from "../TripSelectionStore.ts";

describe("TripSelectionStore", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("вибраний список і режим додавання переживають новий екземпляр store", (): void => {
    const store = new TripSelectionStore();
    store.select("l2");
    store.setAddOnlyToSelected(true);

    expect(new TripSelectionStore().state.getState()).toEqual({
      listId: "l2",
      addOnlyToSelected: true,
    });
  });

  it("пошкоджений чи невідомий запис — типові значення", (): void => {
    localStorage.setItem(
      "trip.selection",
      JSON.stringify({ state: { listId: 7, addOnlyToSelected: "yes" }, version: 0 }),
    );
    expect(new TripSelectionStore().state.getState()).toEqual({
      listId: null,
      addOnlyToSelected: false,
    });

    localStorage.setItem("trip.selection", JSON.stringify({ state: { listId: "l1" }, version: 0 }));
    expect(new TripSelectionStore().state.getState()).toEqual({
      listId: "l1",
      addOnlyToSelected: false,
    });

    localStorage.setItem("trip.selection", "{");
    expect(new TripSelectionStore().state.getState()).toEqual({
      listId: null,
      addOnlyToSelected: false,
    });
  });
});
