import { afterEach, describe, expect, it } from "vitest";
import { StocksColumnsStore } from "../StocksColumnsStore.ts";
import { StocksListSettingsStore } from "../StocksListSettingsStore.ts";

describe("StocksListSettingsStore", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("вибір сортування переживає новий екземпляр store", (): void => {
    new StocksListSettingsStore()
      .forSection("chemicals")
      .update({ sortBy: "name", sortDirection: "descending" });

    expect(new StocksListSettingsStore().forSection("chemicals").state.getState()).toEqual({
      sortBy: "name",
      sortDirection: "descending",
    });
  });

  it("запис без напрямку (до сортування в заголовках) — вибір лишається, напрям типовий", (): void => {
    localStorage.setItem(
      "chemicals.listSettings",
      JSON.stringify({ state: { sortBy: "category" }, version: 0 }),
    );

    expect(new StocksListSettingsStore().forSection("chemicals").state.getState()).toEqual({
      sortBy: "category",
      sortDirection: "ascending",
    });
  });

  it("пошкоджений запис — типові налаштування", (): void => {
    localStorage.setItem("chemicals.listSettings", "{");

    expect(new StocksListSettingsStore().forSection("chemicals").state.getState()).toEqual({
      sortBy: "status",
      sortDirection: "ascending",
    });
  });
});

describe("StocksColumnsStore", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("видимі колонки зберігаються і спільні для всіх розділів запасів", (): void => {
    new StocksColumnsStore().update({
      showCategory: false,
      showPriority: true,
      showQuantity: true,
    });

    expect(new StocksColumnsStore().state.getState()).toEqual({
      showCategory: false,
      showPriority: true,
      showQuantity: true,
    });
  });

  it("пошкоджений запис — типові колонки", (): void => {
    localStorage.setItem("inventory.columnSettings", "{");

    expect(new StocksColumnsStore().state.getState()).toEqual({
      showCategory: true,
      showPriority: false,
      showQuantity: false,
    });
  });
});
