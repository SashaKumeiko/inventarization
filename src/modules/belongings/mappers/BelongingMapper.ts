import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { NewBelongingDto } from "../dto/belonging.ts";
import type { Belonging } from "../entities/belonging.ts";
import { BelongingSchema } from "../schemas/belonging.ts";
import type { NewBelonging } from "../types/belonging.ts";
import { findSectionCategory } from "../utils/sectionCategories.ts";

const decodeBelonging = Schema.decodeUnknownResult(BelongingSchema);

/** Документ `items` ↔ річ (ADR-027, ADR-032). Без стану: store отримує один екземпляр. */
export class BelongingMapper {
  /**
   * Пошкоджена річ (відсутнє поле, невірний тип, невідомий розділ) — `null`, store її відкидає,
   * решта показується (ADR-025). Категорія не зі свого розділу (її могла записати новіша версія
   * застосунку) — `"other"`.
   */
  toEntity(id: string, raw: unknown): Belonging | null {
    const result = decodeBelonging(raw);
    if (Result.isFailure(result)) {
      return null;
    }
    const { module, category } = result.success;
    return { id, ...result.success, category: findSectionCategory(module, category) ?? "other" };
  }

  /** Документ нової речі: лише поля речі, `updatedAt` ставить api (`serverTimestamp()`). */
  toDto(item: NewBelonging): NewBelongingDto {
    return {
      name: item.name,
      module: item.module,
      category: item.category,
      updatedBy: item.updatedBy,
    };
  }
}
