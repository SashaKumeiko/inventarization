import { describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import type { RouterNavigation } from "../../../../shared/types/router.ts";
import { DISPLAY_NAME_MAX_LENGTH, HOUSEHOLD_NAME_MAX_LENGTH } from "../../consts/names.ts";
import { JOIN_PATH } from "../../paths.ts";
import { createTestHouseholdStore } from "../../stores/__tests__/fakeHouseholdApi.ts";
import { OnboardingViewModel } from "../OnboardingViewModel.ts";

function createOnboarding(): ReturnType<typeof createTestHouseholdStore> & {
  vm: OnboardingViewModel;
  navigate: RouterNavigation["navigate"];
} {
  const test = createTestHouseholdStore();
  test.store.start("u1");
  test.notifyProfile(null);
  const navigate = vi.fn<RouterNavigation["navigate"]>().mockResolvedValue(undefined);
  return { ...test, vm: new OnboardingViewModel(test.store, { navigate }), navigate };
}

describe("OnboardingViewModel", (): void => {
  it("вимагає ім'я й назву та обрізає їх перед створенням", async (): Promise<void> => {
    const { api, vm } = createOnboarding();

    await expect(vm.create("   ", "Наш дім")).resolves.toBe(uk.household.displayNameRequired);
    await expect(vm.create("Оля", "  ")).resolves.toBe(uk.household.householdNameRequired);
    expect(api.createHouseholdBatch).not.toHaveBeenCalled();

    await expect(vm.create(" Оля ", " Наш дім ")).resolves.toBeNull();
    expect(api.createHouseholdBatch).toHaveBeenCalledWith(
      "u1",
      "Оля",
      "Наш дім",
      expect.any(String),
    );
  });

  it("ліміти довжини — у символах, як у правилах, і доступні компоненту з view", async (): Promise<void> => {
    const { vm } = createOnboarding();

    expect(vm.getSnapshot()).toMatchObject({
      displayNameMaxLength: DISPLAY_NAME_MAX_LENGTH,
      householdNameMaxLength: HOUSEHOLD_NAME_MAX_LENGTH,
    });
    await expect(vm.create("я".repeat(41), "Наш дім")).resolves.toBe(
      uk.household.displayNameTooLong,
    );
    await expect(vm.create("Оля", "д".repeat(61))).resolves.toBe(uk.household.householdNameTooLong);
    // Емодзі — один символ, хоч і дві одиниці UTF-16.
    await expect(vm.create("😀".repeat(40), "Наш дім")).resolves.toBeNull();
  });

  it("помилку створення показує текстом з uk.ts, а не повідомленням Firebase", async (): Promise<void> => {
    const { api, vm } = createOnboarding();
    vi.spyOn(console, "error").mockImplementation((): void => {});
    vi.mocked(api.createHouseholdBatch).mockRejectedValue(new Error("FirebaseError: internal"));

    await vm.create("Оля", "Наш дім");

    expect(vm.getSnapshot()).toMatchObject({ pending: false, error: uk.household.createFailed });
    vi.restoreAllMocks();
  });

  it("«У мене є код» відкриває приєднання з чистим станом", async (): Promise<void> => {
    const { store, vm, navigate } = createOnboarding();
    await store.joinHousehold("Оля", "ZZZZ9999");
    expect(store.state.getState().joinStatus).toBe("notFound");

    vm.openJoin();

    expect(store.state.getState().joinStatus).toBe("input");
    expect(navigate).toHaveBeenCalledWith(JOIN_PATH);
  });
});
