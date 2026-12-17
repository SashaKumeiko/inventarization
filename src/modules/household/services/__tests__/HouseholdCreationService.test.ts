import { describe, expect, it, vi } from "vitest";
import type { HouseholdApi } from "../../api/HouseholdApi.ts";
import { HouseholdCreationService } from "../HouseholdCreationService.ts";

describe("HouseholdCreationService", () => {
  it("creates an invite code and sends each request to the atomic api", async () => {
    const createHouseholdBatch = vi
      .fn<HouseholdApi["createHouseholdBatch"]>()
      .mockImplementation(() => Promise.resolve());
    const service = new HouseholdCreationService({ createHouseholdBatch });

    const first = service.createHousehold("u1", "Оля", "Наш дім");
    const second = service.createHousehold("u1", "Оля", "Наш дім");

    expect(second).not.toBe(first);
    expect(createHouseholdBatch).toHaveBeenCalledTimes(2);
    expect(createHouseholdBatch).toHaveBeenNthCalledWith(
      1,
      "u1",
      "Оля",
      "Наш дім",
      expect.stringMatching(/^[A-HJ-NP-Z2-9]{8}$/),
    );
    expect(createHouseholdBatch).toHaveBeenNthCalledWith(
      2,
      "u1",
      "Оля",
      "Наш дім",
      expect.stringMatching(/^[A-HJ-NP-Z2-9]{8}$/),
    );

    await Promise.all([first, second]);
  });
});
