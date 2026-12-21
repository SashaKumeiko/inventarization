import type { TripEntrySchema } from "../schemas/tripEntry.ts";
import type { TripListSchema } from "../schemas/tripList.ts";

/** Документ списку так, як він лежить у Firestore (`archivedAt`, `updatedAt` — `Timestamp`). */
export type TripListDto = (typeof TripListSchema)["Encoded"];

/** Новий список: активний, `updatedAt: serverTimestamp()` ставить api. */
export type NewTripListDto = Omit<TripListDto, "updatedAt" | "archivedAt"> & { archivedAt: null };

/** Документ позиції списку так, як він лежить у Firestore. */
export type TripEntryDto = (typeof TripEntrySchema)["Encoded"];

/** Нова позиція списку без службового часу: його ставить api. */
export type NewTripEntryDto = Omit<TripEntryDto, "updatedAt">;

/** Зміни позиції списку: лише статус чи кількість; `listId` і `itemId` закладені в id документа. */
export type TripEntryChangesDto = Partial<Pick<TripEntryDto, "status" | "quantity">>;
