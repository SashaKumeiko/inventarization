import { describe, expect, it } from "vitest";
import { ShoppingMapper } from "../ShoppingMapper.ts";
import { itemDocument } from "./documents.ts";

describe("ShoppingMapper", (): void => {
  const mapper = new ShoppingMapper();

  it("документ — позиція з id", (): void => {
    expect(mapper.toEntity("i1", itemDocument)).toEqual({
      id: "i1",
      name: "Порошок",
      module: "chemicals",
      category: "laundry",
      status: "low",
      inCart: false,
      updatedAt: new Date("2026-12-17T00:00:00Z"),
      updatedBy: "u1",
    });
  });

  it("пошкоджений документ — null", (): void => {
    expect(mapper.toEntity("i1", { ...itemDocument, status: "empty" })).toBeNull();
  });
});
