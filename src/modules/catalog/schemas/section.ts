import * as Schema from "effect/Schema";
import { TimestampToDate } from "../../../shared/schemas/timestamp.ts";
import { CATALOG_PAGES } from "../consts/pages.ts";

/**
 * Документ `households/{householdId}/sections/{sectionId}` (CAT-01, ADR-038): зміни вбудованого
 * розділу або власний розділ. Поля необов'язкові, бо у вбудованого записано лише змінене; що у
 * власного є `page`, `name` й `icon`, перевіряє маппер: вид розділу видно лише з id документа.
 */
export const SectionSchema = Schema.Struct({
  page: Schema.optionalKey(Schema.Literals(CATALOG_PAGES)),
  name: Schema.optionalKey(Schema.String),
  icon: Schema.optionalKey(Schema.String),
  order: Schema.optionalKey(Schema.Finite),
  hidden: Schema.optionalKey(Schema.Boolean),
  updatedAt: TimestampToDate,
  updatedBy: Schema.String,
});
