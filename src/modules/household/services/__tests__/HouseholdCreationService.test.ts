import { describe, expect, it, vi } from "vitest";
import type { HouseholdApi } from "../../api/HouseholdApi.ts";
import { isInviteCode } from "../../utils/inviteCode.ts";
import { HouseholdCreationService } from "../HouseholdCreationService.ts";

describe("HouseholdCreationService", (): void => {
  it("генерує код запрошення й передає все в атомарне створення", async (): Promise<void> => {
    const createHouseholdBatch = vi
      .fn<HouseholdApi["createHouseholdBatch"]>()
      .mockResolvedValue(undefined);

    await new HouseholdCreationService({ createHouseholdBatch }).createHousehold(
      "u1",
      "Оля",
      "Наш дім",
    );

    expect(createHouseholdBatch).toHaveBeenCalledWith("u1", "Оля", "Наш дім", expect.any(String));
    expect(isInviteCode(createHouseholdBatch.mock.calls[0]?.[3] ?? "")).toBe(true);
  });
});
