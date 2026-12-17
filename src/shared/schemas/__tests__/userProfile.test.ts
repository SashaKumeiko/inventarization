import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import { decodeOrThrow } from "../../utils/decodeOrThrow.ts";
import { UserProfileSchema } from "../userProfile.ts";

const updatedAt = new Date("2026-12-02T10:00:00Z");
const fields = { displayName: "Оля", householdId: "h1", updatedBy: "alice" };
const doc = { ...fields, updatedAt: Timestamp.fromDate(updatedAt) };

const decode = (raw: unknown): (typeof UserProfileSchema)["Type"] =>
  decodeOrThrow(UserProfileSchema, raw, "users/alice");

describe("UserProfileSchema", (): void => {
  it("декодує документ з Date замість Timestamp", (): void => {
    expect(decode(doc)).toEqual({ ...fields, updatedAt });
  });

  it.each([
    ["displayName", null],
    ["householdId", undefined],
    ["updatedAt", "2026-12-02"],
  ])("відхиляє документ, якщо поле %s пошкоджене (%j)", (field, value): void => {
    expect((): void => {
      decode({ ...doc, [field]: value });
    }).toThrow(`поле «${field}»`);
  });
});
