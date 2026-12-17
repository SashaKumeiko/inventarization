import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import { decodeOrThrow } from "../../utils/decodeOrThrow.ts";
import { InviteSchema } from "../invite.ts";

const updatedAt = new Date("2026-12-17T10:00:00Z");
const invite = {
  householdId: "h1",
  updatedAt: Timestamp.fromDate(updatedAt),
  updatedBy: "owner",
};

describe("InviteSchema", (): void => {
  it("декодує запрошення і відкидає невідомі поля", (): void => {
    expect(decodeOrThrow(InviteSchema, { ...invite, extra: true }, "invites/ABCD2345")).toEqual({
      householdId: "h1",
      updatedAt,
      updatedBy: "owner",
    });
  });

  it.each([
    ["householdId", 42],
    ["updatedAt", "2026-12-17"],
    ["updatedBy", null],
  ])("відхиляє пошкоджене поле %s", (field, value): void => {
    expect((): void => {
      decodeOrThrow(InviteSchema, { ...invite, [field]: value }, "invites/ABCD2345");
    }).toThrow(`поле «${field}»`);
  });
});
