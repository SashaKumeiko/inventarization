import { describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { createFakeAppStores } from "../../../composition/__tests__/fakeAppStores.ts";
import { AppLayoutViewModel } from "../AppLayoutViewModel.ts";

describe("AppLayoutViewModel", (): void => {
  it("показує текст офлайну, лише поки немає мережі", (): void => {
    const { stores, setOnline } = createFakeAppStores();
    const vm = new AppLayoutViewModel(stores.connectivity, []);
    expect(vm.getSnapshot().offlineMessage).toBeNull();

    setOnline(false);
    expect(vm.getSnapshot().offlineMessage).toBe(uk.connectivity.offline);

    setOnline(true);
    expect(vm.getSnapshot().offlineMessage).toBeNull();
  });
});
