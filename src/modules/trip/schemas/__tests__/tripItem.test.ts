import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { belongingItemDocument, stockItemDocument } from "../../mappers/__tests__/documents.ts";
import { TripItemSchema } from "../tripItem.ts";

const decode = Schema.decodeUnknownSync(TripItemSchema);

describe("TripItemSchema", (): void => {
  it("позиція запасів — лише назва, модуль, категорія й статус", (): void => {
    expect(decode(stockItemDocument)).toEqual({
      name: "Пластир",
      module: "pharmacy",
      category: "dressings",
      status: "urgent",
    });
  });

  it("річ — без статусу", (): void => {
    expect(decode(belongingItemDocument)).toEqual({
      name: "Кросівки",
      module: "clothes",
      category: "shoes",
    });
  });

  it("модуль і категорія — будь-які рядки", (): void => {
    expect(decode({ ...belongingItemDocument, module: "garage", category: "tools" })).toMatchObject(
      { module: "garage", category: "tools" },
    );
  });

  it.each(["name", "module", "category"])("не декодує документ без поля %s", (field): void => {
    const { [field]: _, ...rest } = belongingItemDocument as Record<string, unknown>;
    expect((): void => {
      decode(rest);
    }).toThrow(field);
  });

  it.each([
    ["name", 42],
    ["module", null],
    ["category", 1],
    ["status", "unknown"],
    ["status", null],
  ])("не декодує документ з пошкодженим чи невідомим полем %s (%j)", (field, value): void => {
    expect((): void => {
      decode({ ...stockItemDocument, [field]: value });
    }).toThrow(field);
  });
});
