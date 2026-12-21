import { afterEach, describe, expect, it } from "vitest";
import { TripSelectionStore } from "../TripSelectionStore.ts";

describe("TripSelectionStore", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("вибраний список переживає новий екземпляр store", (): void => {
    new TripSelectionStore().select("l2");

    expect(new TripSelectionStore().state.getState()).toEqual({ listId: "l2" });
  });

  it("пошкоджений чи невідомий запис — нічого не вибрано", (): void => {
    localStorage.setItem("trip.selection", JSON.stringify({ state: { listId: 7 }, version: 0 }));
    expect(new TripSelectionStore().state.getState()).toEqual({ listId: null });

    localStorage.setItem("trip.selection", "{");
    expect(new TripSelectionStore().state.getState()).toEqual({ listId: null });
  });
});
