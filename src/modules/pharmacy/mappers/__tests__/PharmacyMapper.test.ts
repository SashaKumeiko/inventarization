import { describe, expect, it } from "vitest";
import { PharmacyMapper } from "../PharmacyMapper.ts";

describe("PharmacyMapper", (): void => {
  it("зберігає категорію «Для шкіри»", (): void => {
    const mapper = new PharmacyMapper();
    expect(
      mapper.toDto({
        name: "Крем",
        category: "skin",
        status: "ok",
        priority: "necessary",
        quantity: null,
        updatedBy: "u1",
      }),
    ).toMatchObject({ module: "pharmacy", category: "skin" });
  });
});
