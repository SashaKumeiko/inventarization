import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { Item } from "../../../shared/entities/item.ts";
import { ItemSchema } from "../../../shared/schemas/item.ts";

const decodeItem = Schema.decodeUnknownResult(ItemSchema);

/** Документ `items` → позиція списку покупок (ADR-027). Без стану: store отримує один екземпляр. */
export class ShoppingMapper {
  /** Пошкоджена позиція — `null`, store її відкидає, решта списку показується (ADR-025). */
  toEntity(id: string, raw: unknown): Item | null {
    const result = decodeItem(raw);
    return Result.isFailure(result)
      ? null
      : { id, ...result.success, shoppingQuantity: result.success.shoppingQuantity ?? 0 };
  }
}
