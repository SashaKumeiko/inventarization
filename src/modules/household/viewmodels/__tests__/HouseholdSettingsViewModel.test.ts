import { afterEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { createTestHouseholdSettings } from "./testHouseholdSettings.ts";

afterEach((): void => {
  vi.restoreAllMocks();
});

describe("HouseholdSettingsViewModel", (): void => {
  it("показує назву й код двома групами по 4, а без домогосподарства — нічого", (): void => {
    const { household, vm } = createTestHouseholdSettings(true);

    expect(vm.getSnapshot().household).toEqual({
      name: "Наш дім",
      inviteCodeGroups: ["ABCD", "2345"],
    });

    household.store.reset();
    expect(vm.getSnapshot().household).toBeNull();
  });

  it("«Копіювати» копіює код без пробілу й показує «Скопійовано», доки розділ не відкрито знову", async (): Promise<void> => {
    const { share, copyText, vm } = createTestHouseholdSettings(true);

    await vm.copy();

    expect(share).not.toHaveBeenCalled();
    expect(copyText).toHaveBeenCalledExactlyOnceWith("ABCD2345");
    expect(vm.getSnapshot()).toMatchObject({ notice: uk.household.inviteCopied, error: null });

    vm.clearResult();
    expect(vm.getSnapshot().notice).toBeNull();
  });

  it("невдале копіювання — помилка копіювання, а не «Скопійовано»", async (): Promise<void> => {
    vi.spyOn(console, "error").mockImplementation((): void => {});
    const { copyText, vm } = createTestHouseholdSettings(true);
    copyText.mockRejectedValue(new DOMException("Denied", "NotAllowedError"));

    await vm.copy();

    expect(vm.getSnapshot()).toMatchObject({ notice: null, error: uk.household.copyFailed });
  });

  it("передає системному меню текст запрошення з назвою й кодом", async (): Promise<void> => {
    const { share, copyText, vm } = createTestHouseholdSettings(true);

    await vm.share();

    expect(share).toHaveBeenCalledExactlyOnceWith(
      "Приєднуйтеся до домогосподарства «Наш дім» у застосунку «Домашні запаси». Код запрошення: ABCD2345. Відкрити застосунок: https://inventarization-d70af.firebaseapp.com",
    );
    expect(copyText).not.toHaveBeenCalled();
    expect(vm.getSnapshot()).toMatchObject({ notice: null, error: null });
  });

  it("без Web Share копіює лише код і показує «Скопійовано», доки розділ не відкрито знову", async (): Promise<void> => {
    const { share, copyText, vm } = createTestHouseholdSettings(false);

    await vm.share();

    expect(share).not.toHaveBeenCalled();
    expect(copyText).toHaveBeenCalledExactlyOnceWith("ABCD2345");
    expect(vm.getSnapshot()).toMatchObject({ notice: uk.household.inviteCopied, error: null });

    vm.clearResult();
    expect(vm.getSnapshot().notice).toBeNull();
  });

  it("меню, закрите користувачем, — не помилка й не копіювання", async (): Promise<void> => {
    const { share, copyText, vm } = createTestHouseholdSettings(true);
    share.mockRejectedValue(new DOMException("Share canceled", "AbortError"));

    await vm.share();

    expect(copyText).not.toHaveBeenCalled();
    expect(vm.getSnapshot()).toMatchObject({ notice: null, error: null });
  });

  it("інша відмова меню — копіювання, а якщо й воно не вдалося — помилка", async (): Promise<void> => {
    vi.spyOn(console, "error").mockImplementation((): void => {});
    const { share, copyText, vm } = createTestHouseholdSettings(true);
    share.mockRejectedValue(new DOMException("Denied", "NotAllowedError"));

    await vm.share();
    expect(vm.getSnapshot()).toMatchObject({ notice: uk.household.inviteCopied, error: null });

    copyText.mockRejectedValue(new DOMException("Denied", "NotAllowedError"));
    await vm.share();
    expect(vm.getSnapshot()).toMatchObject({ notice: null, error: uk.household.shareFailed });
  });
});
