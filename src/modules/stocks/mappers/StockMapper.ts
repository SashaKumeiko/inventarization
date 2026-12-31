import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { NewItemDto } from "../../../shared/dto/item.ts";
import type { Item } from "../../../shared/entities/item.ts";
import { ItemSchema } from "../../../shared/schemas/item.ts";
import type { NewStockItem } from "../types/newStockItem.ts";

const decodeItem = Schema.decodeUnknownResult(ItemSchema);

/** Документ `items` ↔ запас (ADR-027). Без стану: store отримує один екземпляр. */
export class StockMapper {
  /**
   * Річ і пошкоджений запас — `null`, store їх відкидає (ADR-025). Невідома категорія лишається як
   * є: підпис добирає viewmodel за каталогом (ADR-039, ADR-040).
   */
  toEntity(id: string, raw: unknown): Item | null {
    const result = decodeItem(raw);
    return Result.isFailure(result)
      ? null
      : { id, ...result.success, shoppingQuantity: result.success.shoppingQuantity ?? 0 };
  }

  /** Документ нової позиції: не в кошику; `updatedAt` ставить api (`serverTimestamp()`). */
  toDto(item: NewStockItem): NewItemDto {
    return {
      name: item.name,
      module: item.module,
      category: item.category,
      status: item.status,
      priority: item.priority,
      quantity: item.quantity,
      shoppingQuantity: 0,
      inCart: false,
      updatedBy: item.updatedBy,
    };
  }
}
