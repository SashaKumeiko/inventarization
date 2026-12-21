import type { TripEntry } from "../entities/tripEntry.ts";
import type { TripList } from "../entities/tripList.ts";

/** Новий список для запису: завжди активний; `id` дає store, `updatedAt` — сервер. */
export type NewTripList = Pick<TripList, "name" | "updatedBy">;

/** Нова позиція списку: статус завжди «взяти» (REQ-TRIP-05), id документа — з `listId` і `itemId`. */
export type NewTripEntry = Pick<TripEntry, "listId" | "itemId" | "quantity" | "updatedBy">;
