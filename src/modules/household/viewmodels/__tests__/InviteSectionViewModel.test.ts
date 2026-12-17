import { afterEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import {
  createTestHouseholdStore,
  householdDocument,
  profileDocument,
} from "../../stores/__tests__/fakeHouseholdApi.ts";
import { createTestInviteShareStore } from "../../stores/__tests__/fakeShareApi.ts";
import { InviteSectionViewModel } from "../InviteSectionViewModel.ts";

function createInvite(canShare: boolean): ReturnType<typeof createTestInviteShareStore> & {
  household: ReturnType<typeof createTestHouseholdStore>;
  vm: InviteSectionViewModel;
} {
  const household = createTestHouseholdStore();
  household.store.start("u1");
  household.notifyProfile(profileDocument);
  household.notifyHousehold(householdDocument);
  const inviteShare = createTestInviteShareStore(canShare);
  const vm = new InviteSectionViewModel(household.store, inviteShare.store);
  return { ...inviteShare, household, vm };
}

afterEach((): void => {
  vi.restoreAllMocks();
});

describe("InviteSectionViewModel", (): void => {
  it("показує назву й код, а без домогосподарства — нічого", (): void => {
    const { household, vm } = createInvite(true);

    expect(vm.getSnapshot().household).toEqual({ name: "Наш дім", inviteCode: "ABCD2345" });

    household.store.reset();
    expect(vm.getSnapshot().household).toBeNull();
  });

  it("передає системному меню текст запрошення з назвою й кодом", async (): Promise<void> => {
    const { share, copyText, vm } = createInvite(true);

    await vm.share();

    expect(share).toHaveBeenCalledExactlyOnceWith(
      "Приєднуйтеся до домогосподарства «Наш дім» у застосунку «Домашні запаси». Код запрошення: ABCD2345. Відкрити застосунок: https://inventarization-d70af.firebaseapp.com",
    );
    expect(copyText).not.toHaveBeenCalled();
    expect(vm.getSnapshot()).toMatchObject({ notice: null, error: null });
  });

  it("без Web Share копіює лише код і показує «Скопійовано», доки секцію не відкрито знову", async (): Promise<void> => {
    const { share, copyText, vm } = createInvite(false);

    await vm.share();

    expect(share).not.toHaveBeenCalled();
    expect(copyText).toHaveBeenCalledExactlyOnceWith("ABCD2345");
    expect(vm.getSnapshot()).toMatchObject({ notice: uk.household.inviteCopied, error: null });

    vm.clearResult();
    expect(vm.getSnapshot().notice).toBeNull();
  });

  it("меню, закрите користувачем, — не помилка й не копіювання", async (): Promise<void> => {
    const { share, copyText, vm } = createInvite(true);
    share.mockRejectedValue(new DOMException("Share canceled", "AbortError"));

    await vm.share();

    expect(copyText).not.toHaveBeenCalled();
    expect(vm.getSnapshot()).toMatchObject({ notice: null, error: null });
  });

  it("інша відмова меню — копіювання, а якщо й воно не вдалося — помилка", async (): Promise<void> => {
    vi.spyOn(console, "error").mockImplementation((): void => {});
    const { share, copyText, vm } = createInvite(true);
    share.mockRejectedValue(new DOMException("Denied", "NotAllowedError"));

    await vm.share();
    expect(vm.getSnapshot()).toMatchObject({ notice: uk.household.inviteCopied, error: null });

    copyText.mockRejectedValue(new DOMException("Denied", "NotAllowedError"));
    await vm.share();
    expect(vm.getSnapshot()).toMatchObject({ notice: null, error: uk.household.shareFailed });
  });
});
