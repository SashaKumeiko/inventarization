import { afterEach, describe, expect, it } from "vitest";
import { ShoppingListSettingsStore } from "../ShoppingListSettingsStore.ts";

describe("ShoppingListSettingsStore", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("вибір переживає новий екземпляр", (): void => {
    new ShoppingListSettingsStore().update({ showStatus: false, sortBy: "name" });

    expect(new ShoppingListSettingsStore().state.getState()).toEqual({
      showModule: true,
      onlyNecessary: false,
      showStatus: false,
      showCategory: true,
      showPriority: false,
      showQuantity: false,
      sortBy: "name",
      sortDirection: "ascending",
    });
  });
});
