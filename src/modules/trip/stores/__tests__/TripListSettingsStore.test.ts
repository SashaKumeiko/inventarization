import { afterEach, describe, expect, it } from "vitest";
import { TripListSettingsStore, TripRoadSettingsStore } from "../TripListSettingsStore.ts";

describe("TripListSettingsStore", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("вибір сортування переживає новий екземпляр store", (): void => {
    new TripListSettingsStore().update({ sortBy: "status", sortDirection: "descending" });

    expect(new TripListSettingsStore().state.getState()).toEqual({
      sortBy: "status",
      sortDirection: "descending",
    });
  });

  it("невідомий стовпець (пріоритет, якого у «Валізі» немає) — типовий, напрям лишається", (): void => {
    localStorage.setItem(
      "trip.listSettings",
      JSON.stringify({ state: { sortBy: "priority", sortDirection: "descending" }, version: 0 }),
    );

    expect(new TripListSettingsStore().state.getState()).toEqual({
      sortBy: "name",
      sortDirection: "descending",
    });
  });

  it("пошкоджений запис — типові налаштування", (): void => {
    localStorage.setItem("trip.listSettings", "{");

    expect(new TripListSettingsStore().state.getState()).toEqual({
      sortBy: "name",
      sortDirection: "ascending",
    });
  });

  it("«В дорогу» — своє сортування: типово за статусом, зі стовпцями кількості й розділу", (): void => {
    expect(new TripRoadSettingsStore().state.getState()).toEqual({
      sortBy: "status",
      sortDirection: "ascending",
    });

    new TripRoadSettingsStore().update({ sortBy: "quantity", sortDirection: "descending" });

    expect(new TripRoadSettingsStore().state.getState()).toEqual({
      sortBy: "quantity",
      sortDirection: "descending",
    });
    expect(new TripListSettingsStore().state.getState().sortBy).toBe("name");
  });
});
