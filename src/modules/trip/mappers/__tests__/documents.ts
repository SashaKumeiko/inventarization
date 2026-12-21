import { Timestamp } from "firebase/firestore";

const updatedAt = Timestamp.fromDate(new Date("2026-12-17T00:00:00Z"));

/** Сирий документ активного списку, як його віддає підписка. */
export const tripListDocument = {
  name: "Море",
  archivedAt: null,
  updatedAt,
  updatedBy: "u1",
};

/** Сирий документ архівного списку, заархівованого в момент `at`. */
export const archivedTripListDocument = (at: string, name = "Гори"): Record<string, unknown> => ({
  ...tripListDocument,
  name,
  archivedAt: Timestamp.fromDate(new Date(at)),
});

/** Сирий документ позиції списку `listId` — позиції `itemId`; id документа — `${listId}_${itemId}`. */
export const tripEntryDocument = (
  listId: string,
  itemId: string,
  fields: { status?: string; quantity?: number } = {},
): Record<string, unknown> => ({
  listId,
  itemId,
  status: "toTake",
  quantity: 1,
  updatedAt,
  updatedBy: "u1",
  ...fields,
});

/** Сирий документ речі в `items`. */
export const belongingItemDocument = {
  name: "Кросівки",
  module: "clothes",
  category: "shoes",
  updatedAt,
  updatedBy: "u1",
};

/** Сирий документ позиції запасів у `items`. */
export const stockItemDocument = {
  name: "Пластир",
  module: "pharmacy",
  category: "dressings",
  status: "urgent",
  priority: "necessary",
  quantity: 0,
  shoppingQuantity: 2,
  inCart: false,
  updatedAt,
  updatedBy: "u1",
};
