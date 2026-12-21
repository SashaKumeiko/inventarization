/** Список валізи (`households/{householdId}/tripLists/{id}`, REQ-DATA-10). */
export interface TripList {
  id: string;
  name: string;
  /** `null` — активний; момент архівування — архівний (лише для перегляду, REQ-TRIP-13). */
  archivedAt: Date | null;
  updatedAt: Date;
  updatedBy: string;
}
