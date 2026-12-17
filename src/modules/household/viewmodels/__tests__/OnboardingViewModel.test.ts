import { describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import type { RouterNavigation } from "../../../../shared/types/router.ts";
import { createTestHouseholdStore } from "../../stores/__tests__/fakeHouseholdApi.ts";
import { OnboardingViewModel } from "../OnboardingViewModel.ts";

describe("OnboardingViewModel", () => {
  it("requires a short name and household name, and trims values before creating", async () => {
    const { api, store, notifyProfile } = createTestHouseholdStore();
    store.start("u1");
    notifyProfile(null);
    const navigate = vi.fn<RouterNavigation["navigate"]>().mockResolvedValue(undefined);
    const vm = new OnboardingViewModel(store, { navigate });

    await expect(vm.create("   ", "Наш дім")).resolves.toBe(uk.household.displayNameRequired);
    await expect(vm.create("Оля", "  ")).resolves.toBe(uk.household.householdNameRequired);
    expect(api.createHouseholdBatch).not.toHaveBeenCalled();

    await expect(vm.create(" Оля ", " Наш дім ")).resolves.toBeNull();
    expect(api.createHouseholdBatch).toHaveBeenCalledWith(
      "u1",
      "Оля",
      "Наш дім",
      expect.stringMatching(/^[A-HJ-NP-Z2-9]{8}$/),
    );
  });

  it("validates the name limits and routes to the reserved join entry", async () => {
    const { store } = createTestHouseholdStore();
    const navigate = vi.fn<RouterNavigation["navigate"]>().mockResolvedValue(undefined);
    const vm = new OnboardingViewModel(store, { navigate });

    await expect(vm.create("я".repeat(41), "Наш дім")).resolves.toBe(
      uk.household.displayNameTooLong,
    );
    await expect(vm.create("Оля", "д".repeat(61))).resolves.toBe(uk.household.householdNameTooLong);
    vm.openJoin();

    expect(navigate).toHaveBeenCalledWith("/join");
  });
});
