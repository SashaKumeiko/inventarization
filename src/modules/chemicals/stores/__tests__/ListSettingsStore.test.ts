import { afterEach, describe, expect, it } from "vitest";
import { ListSettingsStore } from "../ListSettingsStore.ts";

describe("ListSettingsStore", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("вибір переживає новий екземпляр store", (): void => {
    new ListSettingsStore().update({ sortBy: "category" });

    expect(new ListSettingsStore().state.getState()).toEqual({
      showCategory: true,
      sortBy: "category",
    });
  });

  it("пошкоджений запис — типові налаштування", (): void => {
    localStorage.setItem("chemicals.listSettings", "{");

    expect(new ListSettingsStore().state.getState()).toEqual({
      showCategory: true,
      sortBy: "status",
    });
  });
});
