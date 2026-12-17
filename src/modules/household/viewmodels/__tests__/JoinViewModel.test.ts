import { describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import type { RouterNavigation } from "../../../../shared/types/router.ts";
import {
  createTestHouseholdStore,
  inviteDocument,
} from "../../stores/__tests__/fakeHouseholdApi.ts";
import { ONBOARDING_PATH } from "../../paths.ts";
import { JoinViewModel } from "../JoinViewModel.ts";

function createJoin(): ReturnType<typeof createTestHouseholdStore> & {
  vm: JoinViewModel;
  navigate: RouterNavigation["navigate"];
} {
  const test = createTestHouseholdStore();
  test.store.start("u1");
  test.notifyProfile(null);
  const navigate = vi.fn<RouterNavigation["navigate"]>().mockResolvedValue(undefined);
  return { ...test, vm: new JoinViewModel(test.store, { navigate }), navigate };
}

describe("JoinViewModel", (): void => {
  it("нормалізує код, обрізає ім'я й показує стани перевірки та успіху", async (): Promise<void> => {
    const { api, vm } = createJoin();
    let finishInvite: ((raw: unknown) => void) | undefined;
    vi.mocked(api.getInvite).mockImplementation(
      (): Promise<unknown> =>
        new Promise((resolve): void => {
          finishInvite = resolve;
        }),
    );

    expect(vm.getSnapshot()).toMatchObject({ checking: false, message: null });
    const joining = vm.join(" Оля ", " abcd 2345 ");
    expect(vm.getSnapshot()).toMatchObject({ checking: true, message: null });
    expect(api.getInvite).toHaveBeenCalledWith("ABCD2345");

    finishInvite?.(inviteDocument);
    await expect(joining).resolves.toBeNull();

    expect(api.joinHouseholdBatch).toHaveBeenCalledWith("u1", "Оля", "h1", "ABCD2345");
    expect(vm.getSnapshot()).toMatchObject({
      checking: false,
      message: { text: uk.household.joinSuccess, isError: false },
    });
  });

  it("ім'я й формат коду перевіряє локально; неправильний формат — те саме «Код не знайдено»", async (): Promise<void> => {
    const { api, vm } = createJoin();

    await expect(vm.join("  ", "ABCD2345")).resolves.toBe(uk.household.displayNameRequired);
    await expect(vm.join("я".repeat(41), "ABCD2345")).resolves.toBe(
      uk.household.displayNameTooLong,
    );
    await expect(vm.join("Оля", "ABCD 34O")).resolves.toBe(uk.household.inviteNotFound);
    expect(api.getInvite).not.toHaveBeenCalled();
    expect(vm.getSnapshot().message).toBeNull();
  });

  it("невідомий код — «Код не знайдено», офлайн — «Немає з'єднання»", async (): Promise<void> => {
    const { api, vm } = createJoin();
    vi.spyOn(console, "error").mockImplementation((): void => {});

    await vm.join("Оля", "ZZZZ9999");
    expect(vm.getSnapshot().message).toEqual({ text: uk.household.inviteNotFound, isError: true });

    vm.clearStatus();
    expect(vm.getSnapshot().message).toBeNull();

    vi.mocked(api.getInvite).mockRejectedValue({ code: "unavailable" });
    await vm.join("Оля", "ZZZZ9999");
    expect(vm.getSnapshot().message).toEqual({ text: uk.household.noConnection, isError: true });
    vi.restoreAllMocks();
  });

  it("«Назад» веде на онбординг", (): void => {
    const { vm, navigate } = createJoin();
    vm.back();

    expect(navigate).toHaveBeenCalledWith(ONBOARDING_PATH);
  });
});
