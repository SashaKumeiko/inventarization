import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { NewItemDto } from "../../../shared/dto/item.ts";
import { PRIORITY_NECESSARY } from "../../../shared/consts/priority.ts";
import { ItemSchema } from "../../../shared/schemas/item.ts";
import { CHEMICAL_CATEGORIES } from "../consts/categories.ts";
import type { ChemicalItem } from "../entities/chemicalItem.ts";
import type { ChemicalCategory } from "../types/categories.ts";
import type { NewChemicalItem } from "../types/chemicalItem.ts";

const decodeItem = Schema.decodeUnknownResult(ItemSchema);

function isChemicalCategory(category: string): category is ChemicalCategory {
  return CHEMICAL_CATEGORIES.some((known): boolean => known === category);
}

/** Документ `items` ↔ позиція хімії (ADR-027). Без стану: store отримує один екземпляр. */
export class ChemicalMapper {
  /**
   * Пошкоджена позиція (відсутнє поле, невірний тип, невідомий `module` чи `status`) — `null`,
   * store її відкидає, решта списку показується (ADR-025). Невідома категорія (її могла записати
   * новіша версія застосунку) — `"other"` (CHEM-02).
   */
  toEntity(id: string, raw: unknown): ChemicalItem | null {
    const result = decodeItem(raw);
    if (Result.isFailure(result)) {
      return null;
    }
    const { module: _module, category, shoppingQuantity, ...fields } = result.success;
    return {
      id,
      ...fields,
      shoppingQuantity: shoppingQuantity ?? 0,
      category: isChemicalCategory(category) ? category : "other",
    };
  }

  /**
   * Документ нової позиції: `module` — `"chemicals"`, `inCart` — `false`, `updatedAt` ставить api
   * (`serverTimestamp()`).
   */
  toDto(item: NewChemicalItem): NewItemDto {
    return {
      name: item.name,
      module: "chemicals",
      category: item.category,
      status: item.status,
      priority: PRIORITY_NECESSARY,
      quantity: null,
      shoppingQuantity: 0,
      inCart: false,
      updatedBy: item.updatedBy,
    };
  }
}
