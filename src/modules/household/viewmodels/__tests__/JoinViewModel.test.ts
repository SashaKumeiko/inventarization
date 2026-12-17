import { describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { createTestHouseholdStore } from "../../stores/__tests__/fakeHouseholdApi.ts";
import { JoinViewModel } from "../JoinViewModel.ts";

describe("JoinViewModel", () => {
  it("normalizes the exact code, trims the name, and exposes checking and success states", async () => {
    const { api, store, notifyProfile } = createTestHouseholdStore({
      toInvite: () => ({ householdId: "h1" }),
    });
    store.start("u1");
    notifyProfile(null);
    let finishInvite: ((raw: unknown) => void) | undefined;
    vi.mocked(api.getInvite).mockImplementation(
      () =>
        new Promise((resolve) => {
          finishInvite = resolve;
        }),
    );
    const vm = new JoinViewModel(store);

    expect(vm.getSnapshot().status).toBe("input");
    const joining = vm.join(" Оля ", " abcd2345 ");
    expect(vm.getSnapshot().status).toBe("checking");
    expect(api.getInvite).toHaveBeenCalledWith("ABCD2345");

    finishInvite?.({ householdId: "h1" });
    await joining;

    expect(api.joinHouseholdBatch).toHaveBeenCalledWith("u1", "Оля", "h1");
    expect(vm.getSnapshot()).toMatchObject({
      status: "success",
      successMessage: uk.household.joinSuccess,
      error: null,
    });
  });

  it("uses the same generic error for malformed and unknown codes and validates the short name", async () => {
    const { api, store } = createTestHouseholdStore();
    store.start("u1");
    const vm = new JoinViewModel(store);

    await expect(vm.join("  ", "ABCD2345")).resolves.toBe(uk.household.displayNameRequired);
    await expect(vm.join("Оля", "ABCD 345")).resolves.toBeNull();
    expect(api.getInvite).not.toHaveBeenCalled();
    expect(vm.getSnapshot()).toMatchObject({
      status: "error",
      error: uk.household.inviteNotFound,
    });

    vm.clearStatus();
    await vm.join("Оля", "ZZZZ9999");
    expect(api.getInvite).toHaveBeenCalledWith("ZZZZ9999");
    expect(vm.getSnapshot()).toMatchObject({
      status: "error",
      error: uk.household.inviteNotFound,
    });
  });
});
