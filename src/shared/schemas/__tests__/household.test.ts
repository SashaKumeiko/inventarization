import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import { decodeOrThrow } from "../../utils/decodeOrThrow.ts";
import { HouseholdSchema } from "../household.ts";

const createdAt = new Date("2026-12-01T10:00:00Z");
const updatedAt = new Date("2026-12-02T10:00:00Z");
const fields = {
  name: "Дім",
  ownerId: "alice",
  memberIds: ["alice", "bob"],
  inviteCode: "ABCD2345",
  updatedBy: "bob",
};
const doc = {
  ...fields,
  createdAt: Timestamp.fromDate(createdAt),
  updatedAt: Timestamp.fromDate(updatedAt),
};

const decode = (raw: unknown): (typeof HouseholdSchema)["Type"] =>
  decodeOrThrow(HouseholdSchema, raw, "households/h1");

describe("HouseholdSchema", (): void => {
  it("декодує документ з Date замість Timestamp і ігнорує невідомі поля", (): void => {
    expect(decode({ ...doc, extra: 1 })).toEqual({ ...fields, createdAt, updatedAt });
  });

  it.each([
    ["name", 42],
    ["memberIds", "alice"],
    ["memberIds", ["alice", 7]],
    ["inviteCode", undefined],
    ["createdAt", "2026-12-01"],
    ["updatedAt", null],
  ])("відхиляє документ, якщо поле %s пошкоджене (%j)", (field, value): void => {
    expect((): void => {
      decode({ ...doc, [field]: value });
    }).toThrow(`поле «${field}»`);
  });
});
