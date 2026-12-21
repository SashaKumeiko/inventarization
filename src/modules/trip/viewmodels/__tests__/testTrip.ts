import { vi, type Mock } from "vitest";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { RouterNavigation } from "../../../../shared/types/router.ts";
import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { TRIP_ITEM_SECTIONS, TRIP_ROAD_SECTION } from "../../consts/sections.ts";
import { belongingItemDocument, createTestTripStore } from "../../stores/__tests__/fakeTripApi.ts";
import {
  TripListSettingsStore,
  TripRoadSettingsStore,
} from "../../stores/TripListSettingsStore.ts";
import { TripSelectionStore } from "../../stores/TripSelectionStore.ts";
import type { TripItemSection } from "../../types/sections.ts";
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

/** Адреси розділів «Запасів» і «Речей» для порожнього розділу: `/source/<розділ>`. */
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Ключі — рівно TRIP_ITEM_SECTIONS, а Object.fromEntries типізує їх лише як string.
const SOURCE_PATHS = Object.fromEntries(
  TRIP_ITEM_SECTIONS.map((section): [TripItemSection, string] => [section, `/source/${section}`]),
) as Record<TripItemSection, string>;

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
  createSectionViewModel: (section: TripItemSection) => TripSectionViewModel;
  createRoadViewModel: () => TripRoadViewModel;
  container: ViewModelContainer;
  connectivity: StoreApi<{ online: boolean }>;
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
  const createViewModel = (section: string | undefined = TRIP_ROAD_SECTION): TripViewModel =>
    new TripViewModel(trip.store, selection, connectivity, section);
  const createSectionViewModel = (section: TripItemSection): TripSectionViewModel =>
    new TripSectionViewModel(trip.store, selection, settings, { navigate }, SOURCE_PATHS, section);
  const createRoadViewModel = (): TripRoadViewModel =>
    new TripRoadViewModel(trip.store, selection, roadSettings, { navigate });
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
    load,
  };
}
