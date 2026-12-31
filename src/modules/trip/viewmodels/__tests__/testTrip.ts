import { vi, type Mock } from "vitest";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { RouterNavigation } from "../../../../shared/types/router.ts";
import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import {
  type CatalogSections,
  type CatalogState,
  INITIAL_CATALOG_STATE,
} from "../../../catalog/index.ts";
import { TRIP_ROAD_SECTION } from "../../consts/sections.ts";
import { belongingItemDocument, createTestTripStore } from "../../stores/__tests__/fakeTripApi.ts";
import {
  TripListSettingsStore,
  TripRoadSettingsStore,
} from "../../stores/TripListSettingsStore.ts";
import { TripSelectionStore } from "../../stores/TripSelectionStore.ts";
import { TripRoadViewModel } from "../TripRoadViewModel.ts";
import { TripSectionViewModel } from "../TripSectionViewModel.ts";
import { TripViewModel } from "../TripViewModel.ts";

export {
  archivedTripListDocument,
  belongingItemDocument,
  stockItemDocument,
  tripEntryDocument,
  tripListDocument,
} from "../../stores/__tests__/fakeTripApi.ts";

/**
 * Запущений store «Валізи» з підміненим api, вибір списку, сортування й мережа; `createViewModel` —
 * шапка сторінки з розділом з адреси, `createSectionViewModel` — розділ з позиціями,
 * `createRoadViewModel` — «В дорогу», а `container`
 * віддає такі екземпляри тесту компонента. `load` повідомляє всі три підписки; без `items` —
 * дві речі розділу «Одяг і взуття».
 */
export function createTestTrip(): ReturnType<typeof createTestTripStore> & {
  selection: TripSelectionStore;
  settings: TripListSettingsStore;
  roadSettings: TripRoadSettingsStore;
  navigate: Mock<RouterNavigation["navigate"]>;
  createViewModel: (section?: string) => TripViewModel;
  createSectionViewModel: (section: string) => TripSectionViewModel;
  createRoadViewModel: () => TripRoadViewModel;
  container: ViewModelContainer;
  connectivity: StoreApi<{ online: boolean }>;
  /** Завантажений каталог без змін користувача. */
  catalog: StoreApi<CatalogState>;
  /** Замінює розділи сторінок, які повернув `change`. */
  setSections: (change: (sections: CatalogSections) => Partial<CatalogSections>) => void;
  load: (
    lists: Record<string, unknown>,
    entries?: Record<string, unknown>,
    items?: Record<string, unknown>,
  ) => void;
} {
  const trip = createTestTripStore();
  trip.store.start({ householdId: "h1", uid: "u1" });
  const selection = new TripSelectionStore();
  const settings = new TripListSettingsStore();
  const roadSettings = new TripRoadSettingsStore();
  const navigate = vi.fn<RouterNavigation["navigate"]>().mockResolvedValue(undefined);
  const connectivity = createStore<{ online: boolean }>()((): { online: boolean } => ({
    online: true,
  }));
  const catalog = createStore<CatalogState>()((): CatalogState => ({
    ...INITIAL_CATALOG_STATE,
    loading: false,
  }));
  const createViewModel = (section: string | undefined = TRIP_ROAD_SECTION): TripViewModel =>
    new TripViewModel(trip.store, selection, connectivity, catalog, section);
  const createSectionViewModel = (section: string): TripSectionViewModel =>
    new TripSectionViewModel(
      trip.store,
      selection,
      settings,
      { navigate },
      catalog,
      ({ page, id }): string => `/${page}/${id}`,
      section,
    );
  const createRoadViewModel = (): TripRoadViewModel =>
    new TripRoadViewModel(trip.store, selection, roadSettings, { navigate }, catalog);
  const container = new ViewModelContainer([
    provide(TripViewModel, createViewModel),
    provide(TripSectionViewModel, createSectionViewModel),
    provide(TripRoadViewModel, createRoadViewModel),
  ]);
  const load = (
    lists: Record<string, unknown>,
    entries: Record<string, unknown> = {},
    items: Record<string, unknown> = { i1: belongingItemDocument, i2: belongingItemDocument },
  ): void => {
    trip.notify("items", items);
    trip.notify("entries", entries);
    trip.notify("lists", lists);
  };
  return {
    ...trip,
    selection,
    settings,
    roadSettings,
    navigate,
    createViewModel,
    createSectionViewModel,
    createRoadViewModel,
    container,
    connectivity,
    catalog,
    setSections: (change): void =>
      catalog.setState(({ sections }): Partial<CatalogState> => ({
        sections: { ...sections, ...change(sections) },
      })),
    load,
  };
}
