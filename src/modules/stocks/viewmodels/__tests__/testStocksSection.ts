import { createStore, type StoreApi } from "zustand/vanilla";
import {
  type CatalogSection,
  type CatalogState,
  INITIAL_CATALOG_STATE,
} from "../../../catalog/index.ts";
import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { createTestStocksStore } from "../../stores/__tests__/fakeStocksApi.ts";
import { StocksColumnsStore } from "../../stores/StocksColumnsStore.ts";
import { StocksListSettingsStore } from "../../stores/StocksListSettingsStore.ts";
import { StocksSectionViewModel } from "../StocksSectionViewModel.ts";

export { belongingDocument, itemDocument } from "../../stores/__tests__/fakeStocksApi.ts";

/**
 * Запущений store запасів з підміненим api, налаштування, мережа й каталог; `createViewModel` —
 * екран розділу (новий, як під час нового відкриття), `vm` — «Хімія», а `container` віддає такі
 * екземпляри тесту компонента.
 */
export function createTestStocksSection(): ReturnType<typeof createTestStocksStore> & {
  vm: StocksSectionViewModel;
  createViewModel: (section?: string) => StocksSectionViewModel;
  container: ViewModelContainer;
  connectivity: StoreApi<{ online: boolean }>;
  /** Завантажений каталог без змін користувача; тест змінює його через `setSections`. */
  catalog: StoreApi<CatalogState>;
  /** Розділи «Запасів» — перелік після `change` над поточним. */
  setSections: (change: (sections: readonly CatalogSection[]) => readonly CatalogSection[]) => void;
} {
  const stocks = createTestStocksStore();
  stocks.store.start({ householdId: "h1", uid: "u1" });
  const settings = new StocksListSettingsStore();
  const columns = new StocksColumnsStore();
  const connectivity = createStore<{ online: boolean }>()((): { online: boolean } => ({
    online: true,
  }));
  const catalog = createStore<CatalogState>()((): CatalogState => ({
    ...INITIAL_CATALOG_STATE,
    loading: false,
  }));
  const createViewModel = (section = "chemicals"): StocksSectionViewModel =>
    new StocksSectionViewModel(
      stocks.store,
      settings.forSection(section),
      columns,
      connectivity,
      catalog,
      section,
    );
  return {
    ...stocks,
    vm: createViewModel(),
    createViewModel,
    container: new ViewModelContainer([provide(StocksSectionViewModel, createViewModel)]),
    connectivity,
    catalog,
    setSections: (change): void =>
      catalog.setState(({ sections }): Partial<CatalogState> => ({
        sections: { ...sections, stocks: change(sections.stocks) },
      })),
  };
}

/** Розділи з прихованою категорією «Кухня». */
export const withoutKitchen = (sections: readonly CatalogSection[]): readonly CatalogSection[] =>
  sections.map((section): CatalogSection => ({
    ...section,
    categories: section.categories.map((category): (typeof section.categories)[number] => ({
      ...category,
      hidden: category.id === "kitchen",
    })),
  }));
