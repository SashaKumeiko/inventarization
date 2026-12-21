import type { TripEntryStatus } from "../types/entryStatus.ts";

/**
 * Позиція в списку валізи (`households/{householdId}/tripEntries/{listId}_{itemId}`, REQ-DATA-10).
 * Свій статус і кількість у кожному списку (REQ-TRIP-05, REQ-TRIP-08).
 */
export interface TripEntry {
  /** Id документа — `${listId}_${itemId}`. */
  id: string;
  listId: string;
  itemId: string;
  status: TripEntryStatus;
  /** Скільки взяти: ціле від 1. */
  quantity: number;
  updatedAt: Date;
  updatedBy: string;
}
