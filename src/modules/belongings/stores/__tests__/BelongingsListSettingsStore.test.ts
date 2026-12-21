import { afterEach, describe, expect, it } from "vitest";
import { BelongingsListSettingsStore } from "../BelongingsListSettingsStore.ts";

describe("BelongingsListSettingsStore", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("вибір сортування переживає новий екземпляр store", (): void => {
    new BelongingsListSettingsStore().update({ sortBy: "category", sortDirection: "descending" });

    expect(new BelongingsListSettingsStore().state.getState()).toEqual({
      sortBy: "category",
      sortDirection: "descending",
    });
  });

  it("невідомий стовпець (статус, якого в речей немає) — типовий, напрям лишається", (): void => {
    localStorage.setItem(
      "belongings.listSettings",
      JSON.stringify({ state: { sortBy: "status", sortDirection: "descending" }, version: 0 }),
    );

    expect(new BelongingsListSettingsStore().state.getState()).toEqual({
      sortBy: "name",
      sortDirection: "descending",
    });
  });

  it("пошкоджений запис — типові налаштування", (): void => {
    localStorage.setItem("belongings.listSettings", "{");

    expect(new BelongingsListSettingsStore().state.getState()).toEqual({
      sortBy: "name",
      sortDirection: "ascending",
    });
  });
});
