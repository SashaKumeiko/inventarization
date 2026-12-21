import * as Schema from "effect/Schema";
import { TimestampToDate } from "../../../shared/schemas/timestamp.ts";

/**
 * Документ `households/{householdId}/tripLists/{id}` (TRIP-01). Декодування дає поля сутності
 * `TripList` без `id`; невідомі поля відкидає.
 */
export const TripListSchema = Schema.Struct({
  name: Schema.String,
  archivedAt: Schema.NullOr(TimestampToDate),
  updatedAt: TimestampToDate,
  updatedBy: Schema.String,
});
