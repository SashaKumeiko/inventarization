import { describe, expect, it } from "vitest";
import { BELONGING_CATEGORIES } from "../../consts/categories.ts";
import { BELONGING_SECTIONS } from "../../consts/sections.ts";
import { BelongingMapper } from "../BelongingMapper.ts";
import { belongingDocument } from "./documents.ts";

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
    expect(
      mapper.toEntity("i1", { ...belongingDocument, module: "chemicals", category: "laundry" }),
    ).toBeNull();
  });

  it("категорія не зі свого розділу чи невідома — other", (): void => {
    expect(mapper.toEntity("b1", { ...belongingDocument, category: "plush" })).toMatchObject({
      module: "clothes",
      category: "other",
    });
    expect(mapper.toEntity("b1", { ...belongingDocument, category: "socks" })).toMatchObject({
      category: "other",
    });
  });

  it.each(BELONGING_SECTIONS)("кожна категорія розділу %s лишається собою", (module): void => {
    for (const category of BELONGING_CATEGORIES[module]) {
      expect(mapper.toEntity("b1", { ...belongingDocument, module, category })).toMatchObject({
        module,
        category,
      });
    }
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
