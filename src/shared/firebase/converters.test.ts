import { serverTimestamp, Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import {
  householdConverter,
  itemToFirestore,
  parseHousehold,
  parseItem,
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

const item = {
  id: "i1",
  name: "Пральний порошок",
  module: "chemicals",
  category: "laundry",
  status: "low",
  updatedAt,
  updatedBy: "alice",
} as const;

const { id: _itemId, updatedAt: _itemUpdatedAt, ...newItem } = item;
const itemData = { ...newItem, updatedAt: Timestamp.fromDate(updatedAt) };

describe("parseItem", () => {
  it("перетворює повний документ на Item з Date замість Timestamp", () => {
    expect(parseItem("i1", itemData)).toEqual(item);
  });

  it("ігнорує невідомі поля", () => {
    expect(parseItem("i1", { ...itemData, quantity: 3 })).toEqual(item);
  });

  it("повертає null, а не кидає помилку, якщо поля немає", () => {
    const { status: _, ...data } = itemData;
    expect(parseItem("i1", data)).toBeNull();
  });

  it.each([
    ["name", 42],
    ["module", "pharmacy"],
    ["category", null],
    ["status", "empty"],
    ["status", 1],
    ["updatedAt", "2026-12-02"],
  ])("повертає null, якщо поле %s пошкоджене чи невідоме (%j)", (field, value) => {
    expect(parseItem("i1", { ...itemData, [field]: value })).toBeNull();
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

  it("itemToFirestore: пише поля нової позиції, updatedAt — серверний час, updatedBy — з об'єкта", () => {
    expect(itemToFirestore(newItem)).toEqual({ ...newItem, updatedAt: serverTimestamp() });
  });
});
