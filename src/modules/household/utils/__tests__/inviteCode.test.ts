import { describe, expect, it } from "vitest";
import { createInviteCode, generateInviteCode } from "../inviteCode.ts";

describe("inviteCode", () => {
  it("перетворює рівно вісім байтів на код з дозволеного алфавіту", () => {
    const code = generateInviteCode(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]));

    expect(code).toHaveLength(8);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    expect(code).toBe("ABCDEFGH");
  });

  it("використовує криптографічну випадковість і повертає код потрібного формату", () => {
    expect(createInviteCode()).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
  });

  it("відхиляє вхід, який не може дати код із восьми символів", () => {
    expect(() => generateInviteCode(new Uint8Array(7))).toThrow(/рівно 8/);
  });
});
