import { createStore, type StoreApi } from "zustand/vanilla";
import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { createTestChemicalsStore } from "../../stores/__tests__/fakeChemicalsApi.ts";
import { ListSettingsStore } from "../../stores/ListSettingsStore.ts";
import { ChemicalsListViewModel } from "../ChemicalsListViewModel.ts";

export { itemDocument } from "../../stores/__tests__/fakeChemicalsApi.ts";

/** Viewmodel над запущеним store з підміненим api і контейнер з ним для тесту компонента. */
export function createTestChemicalsList(): ReturnType<typeof createTestChemicalsStore> & {
  vm: ChemicalsListViewModel;
  container: ViewModelContainer;
  connectivity: StoreApi<{ online: boolean }>;
} {
  const chemicals = createTestChemicalsStore();
  chemicals.store.start({ householdId: "h1", uid: "u1" });
  const settings = new ListSettingsStore();
  const connectivity = createStore<{ online: boolean }>()((): { online: boolean } => ({
    online: true,
  }));
  const vm = new ChemicalsListViewModel(chemicals.store, settings, connectivity);
  const container = new ViewModelContainer([
    provide(ChemicalsListViewModel, (): ChemicalsListViewModel => vm),
  ]);
  return { ...chemicals, vm, container, connectivity };
}
