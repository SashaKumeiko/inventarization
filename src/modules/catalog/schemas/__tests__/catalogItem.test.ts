import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { CatalogItemSchema } from "../catalogItem.ts";

const item = { module: "chemicals", category: "kitchen" };

const decode = Schema.decodeUnknownSync(CatalogItemSchema);

describe("CatalogItemSchema", (): void => {
  it("лишає розділ, категорію, назву й статус; назва й статус необов'язкові", (): void => {
    const stock = { ...item, name: "Губки", status: "ok" };
    expect(decode({ ...stock, inCart: false })).toEqual(stock);
    expect(decode(item)).toEqual(item);
  });

  it.each(["module", "category"])("не декодує документ без поля %s", (field): void => {
    const { [field]: _, ...rest }: Record<string, unknown> = item;
    expect((): void => {
      decode(rest);
    }).toThrow(field);
  });

  it.each([
    ["module", 1],
    ["category", null],
  ])("не декодує документ з пошкодженим полем %s (%j)", (field, value): void => {
    expect((): void => {
      decode({ ...item, [field]: value });
    }).toThrow(field);
  });
});
