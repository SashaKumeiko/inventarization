import * as Schema from "effect/Schema";
import { TimestampToDate } from "./timestamp.ts";

/** Документ `invites/{code}`. */
export const InviteSchema = Schema.Struct({
  householdId: Schema.String,
  updatedAt: TimestampToDate,
  updatedBy: Schema.String,
});
