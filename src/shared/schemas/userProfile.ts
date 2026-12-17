import * as Schema from "effect/Schema";
import { TimestampToDate } from "./timestamp.ts";

/**
 * Документ `users/{uid}` (HOUSE-01). Сутність `UserProfile` службових полів не має: маппер
 * модуля, що читатиме профіль (HOUSE-02), візьме з декодованого лише потрібні поля.
 */
export const UserProfileSchema = Schema.Struct({
  displayName: Schema.String,
  householdId: Schema.String,
  updatedAt: TimestampToDate,
  updatedBy: Schema.String,
});
