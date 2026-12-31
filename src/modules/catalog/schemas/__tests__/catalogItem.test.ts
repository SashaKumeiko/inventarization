import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { CatalogItemSchema } from "../catalogItem.ts";

const item = { module: "chemicals", category: "kitchen" };

const decode = Schema.decodeUnknownSync(CatalogItemSchema);

describe("CatalogItemSchema", (): void => {
  it("лишає розділ і категорію, решту полів позиції відкидає", (): void => {
    expect(decode({ ...item, name: "Губки", status: "ok", inCart: false })).toEqual(item);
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
