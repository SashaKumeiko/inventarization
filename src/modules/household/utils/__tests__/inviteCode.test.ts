import { describe, expect, it } from "vitest";
import {
  createInviteCode,
  generateInviteCode,
  isInviteCode,
  normalizeInviteCode,
} from "../inviteCode.ts";

describe("inviteCode", (): void => {
  it("перетворює рівно вісім байтів на код з дозволеного алфавіту", (): void => {
    expect(generateInviteCode(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]))).toBe("ABCDEFGH");
    expect(generateInviteCode(new Uint8Array([31, 30, 32, 255, 8, 13, 14, 23]))).toBe("98A9JPQZ");
  });

  it("використовує криптографічну випадковість і повертає код потрібного формату", (): void => {
    expect(isInviteCode(createInviteCode())).toBe(true);
  });

  it("відхиляє вхід, який не може дати код із восьми символів", (): void => {
    expect((): string => generateInviteCode(new Uint8Array(7))).toThrow(/рівно 8/);
  });

  it("нормалізація прибирає всі пробіли й підносить регістр", (): void => {
    expect(normalizeInviteCode(" ab cd\t23\n45 ")).toBe("ABCD2345");
  });

  it.each([
    ["ABCD2345", true],
    ["ABCD234O", false],
    ["ABCD2341", false],
    ["abcd2345", false],
    ["ABCD234", false],
    ["ABCD23456", false],
  ])("isInviteCode(%s) — %s", (code, expected): void => {
    expect(isInviteCode(code)).toBe(expected);
  });
});
