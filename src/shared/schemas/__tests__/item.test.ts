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
  priority: "necessary",
  quantity: null,
  shoppingQuantity: 0,
  inCart: true,
  updatedBy: "alice",
} as const;
const doc = { ...fields, updatedAt: Timestamp.fromDate(updatedAt) };

const decode = Schema.decodeUnknownSync(ItemSchema);

describe("ItemSchema", (): void => {
  it("декодує документ у поля Item з Date замість Timestamp і відкидає невідомі поля", (): void => {
    expect(decode({ ...doc, quantity: 3, extra: true })).toEqual({
      ...fields,
      quantity: 3,
      updatedAt,
    });
  });

  it.each([
    ["name", 42],
    ["module", "unknown"],
    ["category", null],
    ["status", "empty"],
    ["status", 1],
    ["priority", "unknown"],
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

  it("старий документ без кількості покупок має лічильник 0", (): void => {
    const { shoppingQuantity: _, ...legacy } = doc;
    expect(decode({ ...legacy, quantity: 5 })).toMatchObject({ quantity: 5, shoppingQuantity: 0 });
  });

  it("старий документ без пріоритету має значення necessary", (): void => {
    const { priority: _, ...legacy } = doc;
    expect(decode(legacy).priority).toBe("necessary");
  });

  it("кодує поля назад у документ з Timestamp", (): void => {
    expect(Schema.encodeSync(ItemSchema)({ ...fields, updatedAt })).toEqual(doc);
  });
});
