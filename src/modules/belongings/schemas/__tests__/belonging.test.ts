import { Timestamp } from "firebase/firestore";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { BelongingSchema } from "../belonging.ts";

const updatedAt = new Date("2026-12-02T10:00:00Z");
const fields = {
  name: "Паспорт Олі",
  module: "documents",
  category: "identity",
  updatedBy: "alice",
} as const;
const doc = { ...fields, updatedAt: Timestamp.fromDate(updatedAt) };

const decode = Schema.decodeUnknownSync(BelongingSchema);

describe("BelongingSchema", (): void => {
  it("декодує документ з Date замість Timestamp і відкидає невідомі поля", (): void => {
    expect(decode({ ...doc, note: "Зайве" })).toEqual({ ...fields, updatedAt });
  });

  it.each(["name", "module", "category", "updatedAt", "updatedBy"])(
    "не декодує документ без поля %s",
    (field): void => {
      const { [field]: _, ...rest } = doc as Record<string, unknown>;
      expect((): void => {
        decode(rest);
      }).toThrow(field);
    },
  );

  it.each([
    ["name", 42],
    ["module", 7],
    // Статус є лише в запасу.
    ["status", "low"],
    ["category", null],
    ["updatedAt", "2026-12-02"],
    ["updatedBy", 1],
  ])("не декодує документ з пошкодженим чи невідомим полем %s (%j)", (field, value): void => {
    expect((): void => {
      decode({ ...doc, [field]: value });
    }).toThrow(field);
  });

  it("кодує поля назад у документ з Timestamp", (): void => {
    expect(Schema.encodeSync(BelongingSchema)({ ...fields, updatedAt })).toEqual(doc);
  });
});
