import { describe, expect, it } from "vitest";
import { ChemicalMapper } from "../ChemicalMapper.ts";
import { itemDocument } from "./documents.ts";

// Перевірку полів документа тестує ItemSchema (shared/schemas/__tests__/item.test.ts); тут —
// те, що робить маппер понад схему.
const mapper = new ChemicalMapper();

const newItem = {
  name: "Пральний порошок",
  category: "laundry",
  status: "low",
  updatedBy: "alice",
} as const;

describe("ChemicalMapper.toEntity", (): void => {
  it("перетворює документ на ChemicalItem з Date замість Timestamp, без module", (): void => {
    expect(mapper.toEntity("i1", { ...itemDocument, ...newItem, inCart: true })).toEqual({
      id: "i1",
      ...newItem,
      priority: "necessary",
      quantity: null,
      shoppingQuantity: 0,
      inCart: true,
      updatedAt: itemDocument.updatedAt.toDate(),
    });
  });

  it("невідома категорія стає «other»", (): void => {
    expect(mapper.toEntity("i1", { ...itemDocument, category: "garage" })?.category).toBe("other");
  });

  it("пошкоджена позиція — null, а не помилка", (): void => {
    expect(mapper.toEntity("i1", { ...itemDocument, status: "empty" })).toBeNull();
  });

  it("документ не об'єкт — null", (): void => {
    expect(mapper.toEntity("i1", undefined)).toBeNull();
  });
});

describe("ChemicalMapper.toDto", (): void => {
  it("пише поля нової позиції з module «chemicals», не в кошику, без updatedAt (його ставить api)", (): void => {
    expect(mapper.toDto(newItem)).toEqual({
      ...newItem,
      priority: "necessary",
      module: "chemicals",
      inCart: false,
      quantity: null,
      shoppingQuantity: 0,
    });
  });
});
