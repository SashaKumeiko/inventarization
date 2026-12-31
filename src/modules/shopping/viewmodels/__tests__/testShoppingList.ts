import { createStore } from "zustand/vanilla";
import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { createTestShoppingStore } from "../../stores/__tests__/fakeShoppingApi.ts";
import { ShoppingListSettingsStore } from "../../stores/ShoppingListSettingsStore.ts";
import { ShoppingListViewModel } from "../ShoppingListViewModel.ts";

export { itemDocument } from "../../stores/__tests__/fakeShoppingApi.ts";

export function createTestShoppingList(): ReturnType<typeof createTestShoppingStore> & {
  container: ViewModelContainer;
} {
  const test = createTestShoppingStore();
  test.store.start({ householdId: "h1", uid: "u1" });
  const connectivity = createStore<{ online: boolean }>()((): { online: boolean } => ({
    online: true,
  }));
  const container = new ViewModelContainer([
    provide(
      ShoppingListViewModel,
      (): ShoppingListViewModel =>
        new ShoppingListViewModel(
          test.store,
          new ShoppingListSettingsStore(),
          connectivity,
          { navigate: async (): Promise<void> => {} },
          "/stocks/chemicals",
        ),
    ),
  ]);
  return { ...test, container };
}
