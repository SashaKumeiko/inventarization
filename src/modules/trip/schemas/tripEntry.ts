import * as Schema from "effect/Schema";
import { TRIP_ENTRY_QUANTITY_MAX } from "../consts/limits.ts";
import { TimestampToDate } from "../../../shared/schemas/timestamp.ts";
import { TRIP_ENTRY_STATUSES } from "../consts/entryStatuses.ts";

/**
 * Документ `households/{householdId}/tripEntries/{listId}_{itemId}` (TRIP-01). Кількість — ціле від
 * 1, як у `firestore.rules`. Відповідність id документа полям перевіряє маппер.
 */
export const TripEntrySchema = Schema.Struct({
  listId: Schema.String,
  itemId: Schema.String,
  status: Schema.Literals(TRIP_ENTRY_STATUSES),
  quantity: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: TRIP_ENTRY_QUANTITY_MAX })),
  updatedAt: TimestampToDate,
  updatedBy: Schema.String,
});
