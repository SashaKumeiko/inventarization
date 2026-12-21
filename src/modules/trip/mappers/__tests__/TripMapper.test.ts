import { describe, expect, it } from "vitest";
import { TripMapper } from "../TripMapper.ts";
import {
  archivedTripListDocument,
  belongingItemDocument,
  stockItemDocument,
  tripEntryDocument,
  tripListDocument,
} from "./documents.ts";

describe("TripMapper", (): void => {
  const mapper = new TripMapper();

  it("список — з id; пошкоджений — null", (): void => {
    expect(mapper.toList("l1", tripListDocument)).toEqual({
      id: "l1",
      name: "Море",
      archivedAt: null,
      updatedAt: new Date("2026-12-17T00:00:00Z"),
      updatedBy: "u1",
    });
    expect(mapper.toList("l2", archivedTripListDocument("2026-12-10T00:00:00Z"))).toMatchObject({
      archivedAt: new Date("2026-12-10T00:00:00Z"),
    });
    expect(mapper.toList("l1", { ...tripListDocument, name: 1 })).toBeNull();
  });

  it("запис — з id; пошкоджений — null", (): void => {
    expect(mapper.toEntry("l1_i1", tripEntryDocument("l1", "i1", { quantity: 4 }))).toEqual({
      id: "l1_i1",
      listId: "l1",
      itemId: "i1",
      status: "toTake",
      quantity: 4,
      updatedAt: new Date("2026-12-17T00:00:00Z"),
      updatedBy: "u1",
    });
    expect(mapper.toEntry("l1_i1", tripEntryDocument("l1", "i1", { status: "ok" }))).toBeNull();
  });

  it("запис, id якого не `${listId}_${itemId}`, — null", (): void => {
    expect(mapper.toEntry("l2_i1", tripEntryDocument("l1", "i1"))).toBeNull();
    expect(mapper.toEntry("whatever", tripEntryDocument("l1", "i1"))).toBeNull();
  });

  it("позиція запасів зберігає статус, річ — status: null; пошкоджена — null", (): void => {
    expect(mapper.toItem("i1", stockItemDocument)).toEqual({
      id: "i1",
      name: "Пластир",
      module: "pharmacy",
      category: "dressings",
      status: "urgent",
    });
    expect(mapper.toItem("b1", belongingItemDocument)).toEqual({
      id: "b1",
      name: "Кросівки",
      module: "clothes",
      category: "shoes",
      status: null,
    });
    expect(mapper.toItem("b1", { ...belongingItemDocument, name: null })).toBeNull();
  });

  it("новий список — активний, без updatedAt", (): void => {
    expect(mapper.toListDto({ name: "Море", updatedBy: "u1" })).toEqual({
      name: "Море",
      archivedAt: null,
      updatedBy: "u1",
    });
  });

  it("нова позиція списку — «взяти» з кількістю", (): void => {
    expect(mapper.toEntryDto({ listId: "l1", itemId: "i1", quantity: 3, updatedBy: "u1" })).toEqual(
      { listId: "l1", itemId: "i1", status: "toTake", quantity: 3, updatedBy: "u1" },
    );
  });
});
