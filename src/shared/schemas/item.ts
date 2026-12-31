import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { PRIORITIES, PRIORITY_NECESSARY } from "../consts/priority.ts";
import { STATUSES } from "../consts/status.ts";
import { TimestampToDate } from "./timestamp.ts";

/**
 * Документ `households/{householdId}/items/{id}` (CHEM-01). Декодування дає поля сутності `Item` без `id`
 * (адреса документа); невідомі поля відкидає: їх могла записати новіша версія застосунку.
 * `module` — рядок: розділ може бути власним (ADR-038). Річ не декодується, бо не має `status`.
 * `inCart` з'явилося в SHOP-01: документ без нього (записаний раніше) — не в кошику, без міграції.
 */
export const ItemSchema = Schema.Struct({
  name: Schema.String,
  module: Schema.String,
  category: Schema.String,
  status: Schema.Literals(STATUSES),
  priority: Schema.Literals(PRIORITIES).pipe(
    Schema.withDecodingDefaultKey(Effect.succeed(PRIORITY_NECESSARY)),
  ),
  quantity: Schema.NullOr(Schema.Number).pipe(Schema.withDecodingDefaultKey(Effect.succeed(null))),
  shoppingQuantity: Schema.NullOr(Schema.Number).pipe(
    Schema.withDecodingDefaultKey(Effect.succeed(0)),
  ),
  inCart: Schema.Boolean.pipe(Schema.withDecodingDefaultKey(Effect.succeed(false))),
  updatedAt: TimestampToDate,
  updatedBy: Schema.String,
});
