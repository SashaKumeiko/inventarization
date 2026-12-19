import { afterEach, describe, expect, it } from "vitest";
import { ListSettingsStore } from "../ListSettingsStore.ts";

describe("ListSettingsStore", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("вибір переживає новий екземпляр store", (): void => {
    new ListSettingsStore().update({ sortBy: "name", sortDirection: "descending" });

    expect(new ListSettingsStore().state.getState()).toEqual({
      showCategory: true,
      showPriority: false,
      showQuantity: false,
      sortBy: "name",
      sortDirection: "descending",
    });
  });

  it("запис без напрямку (до сортування в заголовках) — вибір лишається, напрям типовий", (): void => {
    localStorage.setItem(
      "chemicals.listSettings",
      JSON.stringify({ state: { showCategory: false, sortBy: "category" }, version: 0 }),
    );

    expect(new ListSettingsStore().state.getState()).toEqual({
      showCategory: false,
      showPriority: false,
      showQuantity: false,
      sortBy: "category",
      sortDirection: "ascending",
    });
  });

  it("пошкоджений запис — типові налаштування", (): void => {
    localStorage.setItem("chemicals.listSettings", "{");

    expect(new ListSettingsStore().state.getState()).toEqual({
      showCategory: true,
      showPriority: false,
      showQuantity: false,
      sortBy: "status",
      sortDirection: "ascending",
    });
  });
});
