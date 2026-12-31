import { describe, expect, it } from "vitest";
import { BelongingMapper } from "../BelongingMapper.ts";
import { belongingDocument, stockDocument } from "./documents.ts";

describe("BelongingMapper", (): void => {
  const mapper = new BelongingMapper();

  it("документ — річ з id", (): void => {
    expect(mapper.toEntity("b1", belongingDocument)).toEqual({
      id: "b1",
      name: "Кросівки",
      module: "clothes",
      category: "shoes",
      updatedAt: new Date("2026-12-17T00:00:00Z"),
      updatedBy: "u1",
    });
  });

  it("пошкоджений документ і позиція запасів — null", (): void => {
    expect(mapper.toEntity("b1", { ...belongingDocument, name: 1 })).toBeNull();
    expect(mapper.toEntity("i1", stockDocument)).toBeNull();
    // Запас власного розділу відрізняє від речі лише статус.
    expect(mapper.toEntity("i2", { ...stockDocument, module: "Garden00000000000000" })).toBeNull();
  });

  it.each([
    { module: "clothes", category: "plush" },
    { module: "clothes", category: "Seeds000000000000000" },
    { module: "Books000000000000000", category: "other" },
  ])("розділ $module і категорія $category лишаються як у базі", ({ module, category }): void => {
    expect(mapper.toEntity("b1", { ...belongingDocument, module, category })).toMatchObject({
      module,
      category,
    });
  });

  it("нова річ — лише поля речі, без статусу, кількості й inCart", (): void => {
    expect(
      mapper.toDto({
        name: "Зарядка",
        module: "electronics",
        category: "chargers",
        updatedBy: "u1",
      }),
    ).toEqual({ name: "Зарядка", module: "electronics", category: "chargers", updatedBy: "u1" });
  });
});
