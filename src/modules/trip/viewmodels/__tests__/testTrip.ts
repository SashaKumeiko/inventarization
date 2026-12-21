import { createStore, type StoreApi } from "zustand/vanilla";
import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { belongingItemDocument, createTestTripStore } from "../../stores/__tests__/fakeTripApi.ts";
import { TripSelectionStore } from "../../stores/TripSelectionStore.ts";
import { TripViewModel } from "../TripViewModel.ts";

export {
  archivedTripListDocument,
  belongingItemDocument,
  tripEntryDocument,
  tripListDocument,
} from "../../stores/__tests__/fakeTripApi.ts";

/**
 * Запущений store «Валізи» з підміненим api, вибір списку й мережа; `createViewModel` — сторінка,
 * а `container` віддає такий екземпляр тесту компонента. `load` повідомляє всі три підписки.
 */
export function createTestTrip(): ReturnType<typeof createTestTripStore> & {
  selection: TripSelectionStore;
  createViewModel: () => TripViewModel;
  container: ViewModelContainer;
  connectivity: StoreApi<{ online: boolean }>;
  load: (lists: Record<string, unknown>, entries?: Record<string, unknown>) => void;
} {
  const trip = createTestTripStore();
  trip.store.start({ householdId: "h1", uid: "u1" });
  const selection = new TripSelectionStore();
  const connectivity = createStore<{ online: boolean }>()((): { online: boolean } => ({
    online: true,
  }));
  const createViewModel = (): TripViewModel =>
    new TripViewModel(trip.store, selection, connectivity);
  const container = new ViewModelContainer([provide(TripViewModel, createViewModel)]);
  const load = (lists: Record<string, unknown>, entries: Record<string, unknown> = {}): void => {
    trip.notify("items", { i1: belongingItemDocument, i2: belongingItemDocument });
    trip.notify("entries", entries);
    trip.notify("lists", lists);
  };
  return { ...trip, selection, createViewModel, container, connectivity, load };
}
