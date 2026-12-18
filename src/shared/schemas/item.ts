import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { MODULE_IDS } from "../consts/item.ts";
import { STATUSES } from "../consts/status.ts";
import { TimestampToDate } from "./timestamp.ts";

/**
 * Документ `households/{householdId}/items/{id}` (CHEM-01). Декодування дає поля сутності `Item` без `id`
 * (адреса документа); невідомі поля відкидає: їх могла записати новіша версія застосунку.
 * `inCart` з'явилося в SHOP-01: документ без нього (записаний раніше) — не в кошику, без міграції.
 */
export const ItemSchema = Schema.Struct({
  name: Schema.String,
  module: Schema.Literals(MODULE_IDS),
  category: Schema.String,
  status: Schema.Literals(STATUSES),
  quantity: Schema.NullOr(Schema.Number).pipe(Schema.withDecodingDefaultKey(Effect.succeed(null))),
  shoppingQuantity: Schema.NullOr(Schema.Number).pipe(
    Schema.withDecodingDefaultKey(Effect.succeed(0)),
  ),
  inCart: Schema.Boolean.pipe(Schema.withDecodingDefaultKey(Effect.succeed(false))),
  updatedAt: TimestampToDate,
  updatedBy: Schema.String,
});
