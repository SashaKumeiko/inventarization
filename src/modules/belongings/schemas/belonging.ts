import * as Schema from "effect/Schema";
import { TimestampToDate } from "../../../shared/schemas/timestamp.ts";

/**
 * Документ речі в `households/{householdId}/items/{id}` (BEL-01). Декодування дає поля сутності
 * `Belonging` без `id`; невідомі поля відкидає: їх могла записати новіша версія застосунку.
 * `status` є в кожного запасу й ніколи — у речі (`firestore.rules`): документ із ним — не річ.
 */
export const BelongingSchema = Schema.Struct({
  name: Schema.String,
  module: Schema.String,
  category: Schema.String,
  status: Schema.optionalKey(Schema.Never),
  updatedAt: TimestampToDate,
  updatedBy: Schema.String,
});
