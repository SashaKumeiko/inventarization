import * as Schema from "effect/Schema";
import { TimestampToDate } from "../../../shared/schemas/timestamp.ts";
import { BELONGING_SECTIONS } from "../consts/sections.ts";

/**
 * Документ речі в `households/{householdId}/items/{id}` (BEL-01). Декодування дає поля сутності
 * `Belonging` без `id`; невідомі поля відкидає: їх могла записати новіша версія застосунку.
 * Категорію за розділом звужує маппер.
 */
export const BelongingSchema = Schema.Struct({
  name: Schema.String,
  module: Schema.Literals(BELONGING_SECTIONS),
  category: Schema.String,
  updatedAt: TimestampToDate,
  updatedBy: Schema.String,
});
