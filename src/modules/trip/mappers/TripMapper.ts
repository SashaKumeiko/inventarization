import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { NewTripEntryDto, NewTripListDto } from "../dto/trip.ts";
import type { TripEntry } from "../entities/tripEntry.ts";
import type { TripItem } from "../entities/tripItem.ts";
import type { TripList } from "../entities/tripList.ts";
import { TripEntrySchema } from "../schemas/tripEntry.ts";
import { TripItemSchema } from "../schemas/tripItem.ts";
import { TripListSchema } from "../schemas/tripList.ts";
import type { NewTripEntry, NewTripList } from "../types/newTrip.ts";
import { tripEntryId } from "../utils/entryId.ts";

const decodeList = Schema.decodeUnknownResult(TripListSchema);
const decodeEntry = Schema.decodeUnknownResult(TripEntrySchema);
const decodeItem = Schema.decodeUnknownResult(TripItemSchema);

/**
 * Документи списків, їх позицій і `items` ↔ сутності «Валізи» (ADR-027). Пошкоджений документ —
 * `null`, store його відкидає, решта показується (ADR-025). Без стану.
 */
export class TripMapper {
  toList(id: string, raw: unknown): TripList | null {
    const result = decodeList(raw);
    return Result.isFailure(result) ? null : { id, ...result.success };
  }

  /** Запис, id якого не `${listId}_${itemId}`, — пошкоджений (правила такого не пропускають). */
  toEntry(id: string, raw: unknown): TripEntry | null {
    const result = decodeEntry(raw);
    if (Result.isFailure(result)) {
      return null;
    }
    const { listId, itemId } = result.success;
    return id === tripEntryId(listId, itemId) ? { id, ...result.success } : null;
  }

  /** Річ без статусу запасу — `status: null`. */
  toItem(id: string, raw: unknown): TripItem | null {
    const result = decodeItem(raw);
    if (Result.isFailure(result)) {
      return null;
    }
    const { name, module, category, status } = result.success;
    return { id, name, module, category, status: status ?? null };
  }

  /** Новий список завжди активний; `updatedAt` ставить api (`serverTimestamp()`). */
  toListDto(list: NewTripList): NewTripListDto {
    return { name: list.name, archivedAt: null, updatedBy: list.updatedBy };
  }

  /** Нова позиція списку — «взяти» (REQ-TRIP-05). Стрілка: store передає її в `map`. */
  readonly toEntryDto = (entry: NewTripEntry): NewTripEntryDto => ({
    listId: entry.listId,
    itemId: entry.itemId,
    status: "toTake",
    quantity: entry.quantity,
    updatedBy: entry.updatedBy,
  });
}
