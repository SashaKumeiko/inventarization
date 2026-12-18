import { afterEach, describe, expect, it } from "vitest";
import { ShoppingListSettingsStore } from "../ShoppingListSettingsStore.ts";

describe("ShoppingListSettingsStore", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("вибір переживає новий екземпляр", (): void => {
    new ShoppingListSettingsStore().update({ showStatus: false, sortBy: "name" });

    expect(new ShoppingListSettingsStore().state.getState()).toEqual({
      showStatus: false,
      showCategory: true,
      showQuantity: false,
      sortBy: "name",
      sortDirection: "ascending",
    });
  });
});
