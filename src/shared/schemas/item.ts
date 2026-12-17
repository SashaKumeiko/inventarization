import * as Schema from "effect/Schema";
import { MODULE_IDS } from "../consts/item.ts";
import { STATUSES } from "../consts/status.ts";
import { TimestampToDate } from "./timestamp.ts";

/**
 * Документ `households/{householdId}/items/{id}` (CHEM-01). Декодування дає поля сутності `Item` без `id`
 * (адреса документа); невідомі поля відкидає: їх могла записати новіша версія застосунку.
 */
export const ItemSchema = Schema.Struct({
  name: Schema.String,
  module: Schema.Literals(MODULE_IDS),
  category: Schema.String,
  status: Schema.Literals(STATUSES),
  updatedAt: TimestampToDate,
  updatedBy: Schema.String,
});
