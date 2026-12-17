import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import { ChemicalMapper } from "../ChemicalMapper.ts";

// Перевірку полів документа тестує ItemSchema (shared/schemas/__tests__/item.test.ts); тут —
// те, що робить маппер понад схему.
const mapper = new ChemicalMapper();
const updatedAt = new Date("2026-12-02T10:00:00Z");

const newItem = {
  name: "Пральний порошок",
  category: "laundry",
  status: "low",
  updatedBy: "alice",
} as const;
const doc = {
  ...newItem,
  module: "chemicals",
  inCart: true,
  updatedAt: Timestamp.fromDate(updatedAt),
};

describe("ChemicalMapper.toEntity", (): void => {
  it("перетворює документ на ChemicalItem з Date замість Timestamp, без module", (): void => {
    expect(mapper.toEntity("i1", doc)).toEqual({ id: "i1", ...newItem, inCart: true, updatedAt });
  });

  it("невідома категорія стає «other»", (): void => {
    expect(mapper.toEntity("i1", { ...doc, category: "garage" })?.category).toBe("other");
  });

  it("пошкоджена позиція — null, а не помилка", (): void => {
    expect(mapper.toEntity("i1", { ...doc, status: "empty" })).toBeNull();
  });

  it("документ не об'єкт — null", (): void => {
    expect(mapper.toEntity("i1", undefined)).toBeNull();
  });
});

describe("ChemicalMapper.toDto", (): void => {
  it("пише поля нової позиції з module «chemicals», не в кошику, без updatedAt (його ставить api)", (): void => {
    expect(mapper.toDto(newItem)).toEqual({ ...newItem, module: "chemicals", inCart: false });
  });
});
