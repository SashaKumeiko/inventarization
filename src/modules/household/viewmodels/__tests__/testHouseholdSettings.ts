import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import {
  createTestHouseholdStore,
  householdDocument,
  profileDocument,
} from "../../stores/__tests__/fakeHouseholdApi.ts";
import { createTestInviteShareStore } from "../../stores/__tests__/fakeShareApi.ts";
import { HouseholdSettingsViewModel } from "../HouseholdSettingsViewModel.ts";

/**
 * Розділ «Домогосподарство» над завантаженим домогосподарством і підміненими Web Share API й
 * буфером обміну; `container` віддає той самий viewmodel тесту компонента.
 */
export function createTestHouseholdSettings(canShare: boolean): ReturnType<
  typeof createTestInviteShareStore
> & {
  household: ReturnType<typeof createTestHouseholdStore>;
  vm: HouseholdSettingsViewModel;
  container: ViewModelContainer;
} {
  const household = createTestHouseholdStore();
  household.store.start("u1");
  household.notifyProfile(profileDocument);
  household.notifyHousehold(householdDocument);
  const inviteShare = createTestInviteShareStore(canShare);
  const vm = new HouseholdSettingsViewModel(household.store, inviteShare.store);
  const container = new ViewModelContainer([
    provide(HouseholdSettingsViewModel, (): HouseholdSettingsViewModel => vm),
  ]);
  return { ...inviteShare, household, vm, container };
}
