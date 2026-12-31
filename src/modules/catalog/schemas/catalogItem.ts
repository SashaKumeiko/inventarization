import * as Schema from "effect/Schema";

/**
 * Позиція `households/{householdId}/items/{id}` — запас чи річ: розділ і категорія, за якими каталог
 * її рахує, назва й ознака запасу. Без назви позиція все одно рахується: інакше розділ з нею
 * здавався б порожнім.
 */
export const CatalogItemSchema = Schema.Struct({
  module: Schema.String,
  category: Schema.String,
  name: Schema.optionalKey(Schema.String),
  status: Schema.optionalKey(Schema.Unknown),
});
