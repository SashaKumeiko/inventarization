import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import { InventoryCategoryMapper } from "../InventoryCategoryMapper.ts";

const updatedAt = new Date("2026-12-18T12:00:00Z");
const document = {
  name: "Вітамін D",
  module: "pharmacy",
  category: "vitamins",
  status: "low",
  inCart: false,
  updatedAt: Timestamp.fromDate(updatedAt),
  updatedBy: "u1",
};

describe("InventoryCategoryMapper", (): void => {
  const mapper = new InventoryCategoryMapper("pharmacy", ["vitamins", "other"], "other");

  it("декодує позицію та замінює невідому категорію на «Інше»", (): void => {
    expect(mapper.toEntity("p1", document)).toEqual({
      id: "p1",
      priority: "necessary",
      name: "Вітамін D",
      category: "vitamins",
      status: "low",
      inCart: false,
      quantity: null,
      shoppingQuantity: 0,
      updatedAt,
      updatedBy: "u1",
    });
    expect(mapper.toEntity("p1", { ...document, category: "future" })?.category).toBe("other");
    expect(mapper.toEntity("p1", { ...document, module: "groceries" })).toBeNull();
  });

  it("готує нову позицію з модулем і початковим статусом", (): void => {
    expect(
      mapper.toDto({
        name: "Вітамін D",
        category: "vitamins",
        status: "ok",
        priority: "necessary",
        quantity: null,
        updatedBy: "u1",
      }),
    ).toEqual({
      name: "Вітамін D",
      module: "pharmacy",
      priority: "necessary",
      category: "vitamins",
      status: "ok",
      inCart: false,
      quantity: null,
      shoppingQuantity: 0,
      updatedBy: "u1",
    });
  });
});
