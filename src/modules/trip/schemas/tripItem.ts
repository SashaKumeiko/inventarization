import * as Schema from "effect/Schema";
import { STATUSES } from "../../../shared/consts/status.ts";

/**
 * Позиція `households/{householdId}/items/{id}` — лише поля, потрібні «Валізі»: і позиції запасів,
 * і речі (ADR-032). `module` і `category` — рядки: переліки належать іншим модулям. Статусу в речі
 * немає, а невідомий статус позиції запасів — пошкоджений документ.
 */
export const TripItemSchema = Schema.Struct({
  name: Schema.String,
  module: Schema.String,
  category: Schema.String,
  status: Schema.optionalKey(Schema.Literals(STATUSES)),
});
