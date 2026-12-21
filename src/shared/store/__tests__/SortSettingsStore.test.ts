import { beforeEach, describe, expect, it } from "vitest";
import { Column, SortDirection } from "../../consts/tableSort.ts";
import { SortSettingsStore } from "../SortSettingsStore.ts";

const STORAGE_NAME = "test.sortSettings";

function createStore(): SortSettingsStore<"name" | "category"> {
  return new SortSettingsStore({
    storageName: STORAGE_NAME,
    defaults: { sortBy: Column.Name, sortDirection: SortDirection.Ascending },
    columns: [Column.Name, Column.Category],
  });
}

describe("SortSettingsStore", (): void => {
  beforeEach((): void => {
    localStorage.clear();
  });

  it("використовує типові налаштування і зберігає зміни у localStorage", (): void => {
    const store = createStore();
    expect(store.state.getState()).toEqual({
      sortBy: Column.Name,
      sortDirection: SortDirection.Ascending,
    });

    store.update({ sortBy: Column.Category, sortDirection: SortDirection.Descending });
    expect(createStore().state.getState()).toEqual({
      sortBy: Column.Category,
      sortDirection: SortDirection.Descending,
    });
  });

  it("замінює невідомі збережені значення типовими", (): void => {
    localStorage.setItem(
      STORAGE_NAME,
      JSON.stringify({ state: { sortBy: "unknown", sortDirection: "sideways" }, version: 0 }),
    );
    expect(createStore().state.getState()).toEqual({
      sortBy: Column.Name,
      sortDirection: SortDirection.Ascending,
    });
  });
});
