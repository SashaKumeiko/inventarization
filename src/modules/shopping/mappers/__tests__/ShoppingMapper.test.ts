import { describe, expect, it } from "vitest";
import { ShoppingMapper } from "../ShoppingMapper.ts";
import { itemDocument } from "./documents.ts";

describe("ShoppingMapper", (): void => {
  const mapper = new ShoppingMapper();

  it("документ — позиція з id", (): void => {
    expect(mapper.toEntity("i1", itemDocument)).toEqual({
      id: "i1",
      name: "Порошок",
      priority: "necessary",
      module: "chemicals",
      category: "laundry",
      status: "low",
      quantity: null,
      shoppingQuantity: 0,
      inCart: false,
      updatedAt: new Date("2026-12-17T00:00:00Z"),
      updatedBy: "u1",
    });
  });

  it("пошкоджений документ — null", (): void => {
    expect(mapper.toEntity("i1", { ...itemDocument, status: "empty" })).toBeNull();
  });

  it("порожній лічильник покупок вважає за 0", (): void => {
    expect(mapper.toEntity("i1", { ...itemDocument, shoppingQuantity: null })).toMatchObject({
      shoppingQuantity: 0,
    });
  });

  it("позиція зі статусом «Немає» залишається у списку покупок", (): void => {
    expect(mapper.toEntity("urgent", { ...itemDocument, status: "urgent" })).toMatchObject({
      id: "urgent",
      status: "urgent",
    });
  });

  it("річ (BEL-01) — не позиція списку покупок: у неї немає статусу", (): void => {
    const { status: _status, inCart: _inCart, ...belonging } = itemDocument;
    expect(mapper.toEntity("b1", { ...belonging, module: "toys", category: "plush" })).toBeNull();
  });

  it("позиція власного розділу лишає свої розділ і категорію", (): void => {
    const own = { module: "Garage00000000000000", category: "Tools000000000000000" };
    expect(mapper.toEntity("i1", { ...itemDocument, ...own })).toMatchObject(own);
  });
});
