import * as Schema from "effect/Schema";
import { TimestampToDate } from "../../../shared/schemas/timestamp.ts";

/**
 * Документ `households/{householdId}/categories/{sectionId}_{categoryId}` (CAT-01, ADR-038): зміни
 * вбудованої категорії або власна категорія. Що у власної є `name` і що id документа відповідає
 * `sectionId`, перевіряє маппер. `tone` — будь-який рядок: колір з новішої версії застосунку не має
 * відкидати весь документ, до відомих його звужує маппер.
 */
export const CategorySchema = Schema.Struct({
  sectionId: Schema.String,
  name: Schema.optionalKey(Schema.String),
  tone: Schema.optionalKey(Schema.String),
  order: Schema.optionalKey(Schema.Finite),
  hidden: Schema.optionalKey(Schema.Boolean),
  updatedAt: TimestampToDate,
  updatedBy: Schema.String,
});
