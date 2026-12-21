import type { TripEntry } from "../entities/tripEntry.ts";

/** Зміни позиції списку: лише змінені поля (ADR-009). */
export type TripEntryChanges = Partial<Pick<TripEntry, "status" | "quantity">>;
