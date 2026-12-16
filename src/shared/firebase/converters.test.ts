import { serverTimestamp, Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import {
  householdConverter,
  parseHousehold,
  parseUserProfile,
  userProfileConverter,
} from "./converters.ts";

const createdAt = new Date("2026-12-01T10:00:00Z");
const updatedAt = new Date("2026-12-02T10:00:00Z");

const household = {
  id: "h1",
  name: "Дім",
  ownerId: "alice",
  memberIds: ["alice", "bob"],
  inviteCode: "ABCD2345",
  createdAt,
  updatedAt,
  updatedBy: "bob",
};

const { id: _id, ...householdFields } = household;
const householdData = {
  ...householdFields,
  createdAt: Timestamp.fromDate(createdAt),
  updatedAt: Timestamp.fromDate(updatedAt),
};

describe("parseHousehold", () => {
  it("перетворює повний документ на Household з Date замість Timestamp", () => {
    expect(parseHousehold("h1", householdData)).toEqual(household);
  });

  it("кидає помилку з адресою документа й полем, якщо поля немає", () => {
    const { inviteCode: _, ...data } = householdData;
    expect(() => parseHousehold("h1", data)).toThrow(/households\/h1: поле «inviteCode»/);
  });

  it.each([
    ["name", 42],
    ["memberIds", "alice"],
    ["memberIds", ["alice", 7]],
    ["createdAt", "2026-12-01"],
    ["updatedAt", null],
  ])("кидає помилку, якщо поле %s пошкоджене (%j)", (field, value) => {
    expect(() => parseHousehold("h1", { ...householdData, [field]: value })).toThrow(
      `поле «${field}»`,
    );
  });
});

describe("parseUserProfile", () => {
  it("перетворює повний документ на UserProfile і ігнорує службові поля", () => {
    const data = {
      displayName: "Оля",
      householdId: "h1",
      updatedAt: Timestamp.fromDate(updatedAt),
      updatedBy: "alice",
    };
    expect(parseUserProfile("alice", data)).toEqual({
      uid: "alice",
      displayName: "Оля",
      householdId: "h1",
    });
  });

  it("кидає помилку, якщо поля немає", () => {
    expect(() => parseUserProfile("alice", { displayName: "Оля" })).toThrow(
      /users\/alice: поле «householdId»/,
    );
  });

  it("кидає помилку, якщо поле пошкоджене", () => {
    expect(() => parseUserProfile("alice", { displayName: null, householdId: "h1" })).toThrow(
      "поле «displayName»",
    );
  });
});

describe("toFirestore", () => {
  it("household: пише дані без id, службові поля ставить сам (updatedBy — власник)", () => {
    expect(householdConverter.toFirestore(household)).toEqual({
      ...householdFields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: "alice",
    });
  });

  it("users: пише ім'я і householdId без uid, службові поля ставить сам (updatedBy — uid)", () => {
    const data = userProfileConverter.toFirestore({
      uid: "alice",
      displayName: "Оля",
      householdId: "h1",
    });
    expect(data).toEqual({
      displayName: "Оля",
      householdId: "h1",
      updatedAt: serverTimestamp(),
      updatedBy: "alice",
    });
  });
});
