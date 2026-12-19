import { afterEach, describe, expect, it } from "vitest";
import { InventoryColumnsStore } from "../../../../shared/inventory/index.ts";
import { ListSettingsStore } from "../ListSettingsStore.ts";

describe("ListSettingsStore", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("вибір сортування переживає новий екземпляр store", (): void => {
    new ListSettingsStore().update({ sortBy: "name", sortDirection: "descending" });

    expect(new ListSettingsStore().state.getState()).toEqual({
      sortBy: "name",
      sortDirection: "descending",
    });
  });

  it("запис без напрямку (до сортування в заголовках) — вибір лишається, напрям типовий", (): void => {
    localStorage.setItem(
      "chemicals.listSettings",
      JSON.stringify({ state: { sortBy: "category" }, version: 0 }),
    );

    expect(new ListSettingsStore().state.getState()).toEqual({
      sortBy: "category",
      sortDirection: "ascending",
    });
  });

  it("пошкоджений запис — типові налаштування", (): void => {
    localStorage.setItem("chemicals.listSettings", "{");

    expect(new ListSettingsStore().state.getState()).toEqual({
      sortBy: "status",
      sortDirection: "ascending",
    });
  });
});

describe("InventoryColumnsStore", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("видимі колонки зберігаються і спільні для всіх інвентарних розділів", (): void => {
    new InventoryColumnsStore().update({
      showCategory: false,
      showPriority: true,
      showQuantity: true,
    });

    expect(new InventoryColumnsStore().state.getState()).toEqual({
      showCategory: false,
      showPriority: true,
      showQuantity: true,
    });
  });

  it("пошкоджений запис — типові колонки", (): void => {
    localStorage.setItem("inventory.columnSettings", "{");

    expect(new InventoryColumnsStore().state.getState()).toEqual({
      showCategory: true,
      showPriority: false,
      showQuantity: false,
    });
  });
});
