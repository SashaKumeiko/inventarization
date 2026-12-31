import { vi, type Mock } from "vitest";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { RouterNavigation } from "../../../../shared/types/router.ts";
import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import {
  type CatalogSection,
  type CatalogState,
  INITIAL_CATALOG_STATE,
} from "../../../catalog/index.ts";
import { createTestShoppingStore } from "../../stores/__tests__/fakeShoppingApi.ts";
import { ShoppingListSettingsStore } from "../../stores/ShoppingListSettingsStore.ts";
import { ShoppingListViewModel } from "../ShoppingListViewModel.ts";

export { itemDocument } from "../../stores/__tests__/fakeShoppingApi.ts";

/**
 * Запущений store покупок з підміненим api, мережа й каталог; `vm` — екран, а `container` віддає
 * такі самі екземпляри тесту компонента.
 */
export function createTestShoppingList(): ReturnType<typeof createTestShoppingStore> & {
  vm: ShoppingListViewModel;
  container: ViewModelContainer;
  connectivity: StoreApi<{ online: boolean }>;
  navigate: Mock<RouterNavigation["navigate"]>;
  /** Розділи «Запасів» завантаженого каталогу — перелік після `change` над поточним. */
  setSections: (change: (sections: readonly CatalogSection[]) => readonly CatalogSection[]) => void;
} {
  const test = createTestShoppingStore();
  test.store.start({ householdId: "h1", uid: "u1" });
  const connectivity = createStore<{ online: boolean }>()((): { online: boolean } => ({
    online: true,
  }));
  const navigate = vi.fn<RouterNavigation["navigate"]>().mockResolvedValue(undefined);
  const catalog = createStore<CatalogState>()((): CatalogState => ({
    ...INITIAL_CATALOG_STATE,
    loading: false,
  }));
  const createViewModel = (): ShoppingListViewModel =>
    new ShoppingListViewModel(
      test.store,
      new ShoppingListSettingsStore(),
      connectivity,
      { navigate },
      catalog,
      (sectionId): string => `/stocks/${sectionId}`,
    );
  return {
    ...test,
    vm: createViewModel(),
    container: new ViewModelContainer([provide(ShoppingListViewModel, createViewModel)]),
    connectivity,
    navigate,
    setSections: (change): void =>
      catalog.setState(({ sections }): Partial<CatalogState> => ({
        sections: { ...sections, stocks: change(sections.stocks) },
      })),
  };
}
