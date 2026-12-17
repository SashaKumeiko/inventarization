import { describe, expect, it, vi, type Mock } from "vitest";
import type { HouseholdApi } from "../../api/HouseholdApi.ts";
import { HouseholdMapper } from "../../mappers/HouseholdMapper.ts";
import { inviteDocument } from "../../mappers/__tests__/documents.ts";
import { HouseholdJoiningService } from "../HouseholdJoiningService.ts";

function createService(invite: unknown): {
  service: HouseholdJoiningService;
  joinHouseholdBatch: Mock<HouseholdApi["joinHouseholdBatch"]>;
} {
  const joinHouseholdBatch = vi
    .fn<HouseholdApi["joinHouseholdBatch"]>()
    .mockResolvedValue(undefined);
  const getInvite = vi.fn<HouseholdApi["getInvite"]>().mockResolvedValue(invite);
  return {
    service: new HouseholdJoiningService({ getInvite, joinHouseholdBatch }, new HouseholdMapper()),
    joinHouseholdBatch,
  };
}

describe("HouseholdJoiningService", (): void => {
  it("за знайденим запрошенням приєднує до його домогосподарства з тим самим кодом", async (): Promise<void> => {
    const { service, joinHouseholdBatch } = createService(inviteDocument);

    await expect(service.joinHousehold("u2", "Тарас", "ABCD2345")).resolves.toBe(true);
    expect(joinHouseholdBatch).toHaveBeenCalledWith("u2", "Тарас", "h1", "ABCD2345");
  });

  it("без запрошення повертає false і нічого не пише", async (): Promise<void> => {
    const { service, joinHouseholdBatch } = createService(null);

    await expect(service.joinHousehold("u2", "Тарас", "ABCD2345")).resolves.toBe(false);
    expect(joinHouseholdBatch).not.toHaveBeenCalled();
  });

  it("пошкоджене запрошення — помилка маппера без запису", async (): Promise<void> => {
    const { service, joinHouseholdBatch } = createService({ householdId: 7 });

    await expect(service.joinHousehold("u2", "Тарас", "ABCD2345")).rejects.toThrow(/invites/);
    expect(joinHouseholdBatch).not.toHaveBeenCalled();
  });
});
