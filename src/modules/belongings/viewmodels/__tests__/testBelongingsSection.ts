import { createStore, type StoreApi } from "zustand/vanilla";
import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { createTestBelongingsStore } from "../../stores/__tests__/fakeBelongingsApi.ts";
import { BelongingsListSettingsStore } from "../../stores/BelongingsListSettingsStore.ts";
import { BelongingsSectionViewModel } from "../BelongingsSectionViewModel.ts";

export { belongingDocument } from "../../stores/__tests__/fakeBelongingsApi.ts";

/**
 * Запущений store речей з підміненим api, сортування й мережа; `createViewModel` — екран розділу,
 * а `container` віддає такий екземпляр тесту компонента.
 */
export function createTestBelongingsSection(): ReturnType<typeof createTestBelongingsStore> & {
  createViewModel: (section: string | undefined) => BelongingsSectionViewModel;
  container: ViewModelContainer;
  connectivity: StoreApi<{ online: boolean }>;
} {
  const belongings = createTestBelongingsStore();
  belongings.store.start({ householdId: "h1", uid: "u1" });
  const settings = new BelongingsListSettingsStore();
  const connectivity = createStore<{ online: boolean }>()((): { online: boolean } => ({
    online: true,
  }));
  const createViewModel = (section: string | undefined): BelongingsSectionViewModel =>
    new BelongingsSectionViewModel(belongings.store, settings, connectivity, section);
  const container = new ViewModelContainer([provide(BelongingsSectionViewModel, createViewModel)]);
  return { ...belongings, createViewModel, container, connectivity };
}
