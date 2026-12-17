import * as Schema from "effect/Schema";
import { TimestampToDate } from "./timestamp.ts";

/** Документ `households/{id}` (HOUSE-01). Декодування дає поля сутності `Household` без `id`. */
export const HouseholdSchema = Schema.Struct({
  name: Schema.String,
  ownerId: Schema.String,
  memberIds: Schema.mutable(Schema.Array(Schema.String)),
  inviteCode: Schema.String,
  createdAt: TimestampToDate,
  updatedAt: TimestampToDate,
  updatedBy: Schema.String,
});
