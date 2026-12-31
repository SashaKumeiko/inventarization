import { describe, expect, it } from "vitest";
import { StockMapper } from "../StockMapper.ts";
import { belongingDocument, itemDocument } from "./documents.ts";

// Перевірку полів документа тестує ItemSchema (shared/schemas/__tests__/item.test.ts); тут —
// те, що робить маппер понад схему.
const mapper = new StockMapper();

const newItem = {
  name: "Пральний порошок",
  module: "chemicals",
  category: "laundry",
  status: "low",
  priority: "desirable",
  quantity: 2,
  updatedBy: "alice",
} as const;

describe("StockMapper.toEntity", (): void => {
  it("перетворює документ на Item з Date замість Timestamp", (): void => {
    expect(mapper.toEntity("i1", { ...itemDocument, ...newItem, inCart: true })).toEqual({
      id: "i1",
      ...newItem,
      shoppingQuantity: 0,
      inCart: true,
      updatedAt: itemDocument.updatedAt.toDate(),
    });
  });

  it("старий документ без потреби й кількостей — «необхідно», без кількості", (): void => {
    expect(
      mapper.toEntity("p1", { ...itemDocument, module: "pharmacy", category: "vitamins" }),
    ).toMatchObject({
      module: "pharmacy",
      category: "vitamins",
      priority: "necessary",
      quantity: null,
      shoppingQuantity: 0,
    });
  });

  it("невідома категорія лишається як у базі: «Інше» показує viewmodel", (): void => {
    expect(mapper.toEntity("i1", { ...itemDocument, category: "garage" })?.category).toBe("garage");
  });

  it("пошкоджена позиція — null, а не помилка", (): void => {
    expect(mapper.toEntity("i1", { ...itemDocument, status: "empty" })).toBeNull();
  });

  it("документ не об'єкт — null", (): void => {
    expect(mapper.toEntity("i1", undefined)).toBeNull();
  });

  it("річ із тієї самої колекції — null", (): void => {
    expect(mapper.toEntity("b1", belongingDocument)).toBeNull();
  });
});

describe("StockMapper.toDto", (): void => {
  it("пише поля нової позиції, не в кошику, без updatedAt (його ставить api)", (): void => {
    expect(mapper.toDto(newItem)).toEqual({ ...newItem, inCart: false, shoppingQuantity: 0 });
  });
});
