import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { NewBelongingDto } from "../dto/belonging.ts";
import type { Belonging } from "../entities/belonging.ts";
import { BelongingSchema } from "../schemas/belonging.ts";
import type { NewBelonging } from "../types/belonging.ts";

const decodeBelonging = Schema.decodeUnknownResult(BelongingSchema);

/** Документ `items` ↔ річ (ADR-027, ADR-032). Без стану: store отримує один екземпляр. */
export class BelongingMapper {
  /**
   * Запас і пошкоджена річ — `null`, store їх відкидає (ADR-025). Невідомі розділ і категорія
   * лишаються як є (ADR-039).
   */
  toEntity(id: string, raw: unknown): Belonging | null {
    const result = decodeBelonging(raw);
    return Result.isFailure(result) ? null : { id, ...result.success };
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
