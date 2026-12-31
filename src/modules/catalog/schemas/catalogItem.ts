import * as Schema from "effect/Schema";

/**
 * Позиція `households/{householdId}/items/{id}` — запас чи річ: лише розділ і категорія, за якими
 * каталог її рахує.
 */
export const CatalogItemSchema = Schema.Struct({
  module: Schema.String,
  category: Schema.String,
});
