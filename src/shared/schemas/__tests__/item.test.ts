import { Timestamp } from "firebase/firestore";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { ItemSchema } from "../item.ts";

const updatedAt = new Date("2026-12-02T10:00:00Z");
const fields = {
  name: "Пральний порошок",
  module: "chemicals",
  category: "laundry",
  status: "low",
  inCart: true,
  updatedBy: "alice",
} as const;
const doc = { ...fields, updatedAt: Timestamp.fromDate(updatedAt) };

const decode = Schema.decodeUnknownSync(ItemSchema);

describe("ItemSchema", (): void => {
  it("декодує документ у поля Item з Date замість Timestamp і відкидає невідомі поля", (): void => {
    expect(decode({ ...doc, quantity: 3 })).toEqual({ ...fields, updatedAt });
  });

  it.each([
    ["name", 42],
    ["module", "pharmacy"],
    ["category", null],
    ["status", "empty"],
    ["status", 1],
    ["inCart", "true"],
    ["inCart", null],
    ["updatedAt", "2026-12-02"],
    ["updatedBy", undefined],
  ])("не декодує документ з пошкодженим чи невідомим полем %s (%j)", (field, value): void => {
    expect((): void => {
      decode({ ...doc, [field]: value });
    }).toThrow(field);
  });

  it("документ без inCart (записаний до SHOP-01) — не в кошику", (): void => {
    const { inCart: _, ...withoutInCart } = doc;
    expect(decode(withoutInCart)).toEqual({ ...fields, inCart: false, updatedAt });
  });

  it("кодує поля назад у документ з Timestamp", (): void => {
    expect(Schema.encodeSync(ItemSchema)({ ...fields, updatedAt })).toEqual(doc);
  });
});
