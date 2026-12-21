import { Timestamp } from "firebase/firestore";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { TRIP_ENTRY_QUANTITY_MAX } from "../../consts/limits.ts";
import { TripEntrySchema } from "../tripEntry.ts";

const updatedAt = new Date("2026-12-02T10:00:00Z");
const fields = {
  listId: "l1",
  itemId: "i1",
  status: "packed",
  quantity: 4,
  updatedBy: "alice",
} as const;
const doc = { ...fields, updatedAt: Timestamp.fromDate(updatedAt) };

const decode = Schema.decodeUnknownSync(TripEntrySchema);

describe("TripEntrySchema", (): void => {
  it("декодує запис з Date і відкидає невідомі поля", (): void => {
    expect(decode({ ...doc, note: "Зайве" })).toEqual({ ...fields, updatedAt });
  });

  it.each(["listId", "itemId", "status", "quantity", "updatedAt", "updatedBy"])(
    "не декодує документ без поля %s",
    (field): void => {
      const { [field]: _, ...rest } = doc as Record<string, unknown>;
      expect((): void => {
        decode(rest);
      }).toThrow(field);
    },
  );

  it.each([
    ["listId", 1],
    ["itemId", null],
    ["status", "ok"],
    ["status", "unknown"],
    ["quantity", 0],
    ["quantity", -1],
    ["quantity", 1.5],
    ["quantity", TRIP_ENTRY_QUANTITY_MAX + 1],
    ["quantity", "2"],
    ["updatedAt", "2026-12-02"],
    ["updatedBy", 1],
  ])("не декодує документ з пошкодженим чи невідомим полем %s (%j)", (field, value): void => {
    expect((): void => {
      decode({ ...doc, [field]: value });
    }).toThrow(field);
  });

  it("кількість від 1 до TRIP_ENTRY_QUANTITY_MAX", (): void => {
    expect(decode({ ...doc, quantity: 1 }).quantity).toBe(1);
    expect(decode({ ...doc, quantity: TRIP_ENTRY_QUANTITY_MAX }).quantity).toBe(
      TRIP_ENTRY_QUANTITY_MAX,
    );
  });
});
