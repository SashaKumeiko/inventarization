import { createStore, type StoreApi } from "zustand/vanilla";
import { InventoryColumnsStore } from "../../../../shared/inventory/index.ts";
import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { createTestChemicalsStore } from "../../stores/__tests__/fakeChemicalsApi.ts";
import { ListSettingsStore } from "../../stores/ListSettingsStore.ts";
import { ChemicalsListViewModel } from "../ChemicalsListViewModel.ts";

export { itemDocument } from "../../stores/__tests__/fakeChemicalsApi.ts";

/** Viewmodel над запущеним store з підміненим api і контейнер з ним для тесту компонента. */
export function createTestChemicalsList(): ReturnType<typeof createTestChemicalsStore> & {
  vm: ChemicalsListViewModel;
  /** Ще один viewmodel над тими самими stores, як під час нового відкриття екрана. */
  createViewModel: () => ChemicalsListViewModel;
  container: ViewModelContainer;
  connectivity: StoreApi<{ online: boolean }>;
} {
  const chemicals = createTestChemicalsStore();
  chemicals.store.start({ householdId: "h1", uid: "u1" });
  const settings = new ListSettingsStore();
  const columns = new InventoryColumnsStore();
  const connectivity = createStore<{ online: boolean }>()((): { online: boolean } => ({
    online: true,
  }));
  const createViewModel = (): ChemicalsListViewModel =>
    new ChemicalsListViewModel(chemicals.store, settings, columns, connectivity);
  const vm = createViewModel();
  const container = new ViewModelContainer([
    provide(ChemicalsListViewModel, (): ChemicalsListViewModel => vm),
  ]);
  return { ...chemicals, vm, createViewModel, container, connectivity };
}
