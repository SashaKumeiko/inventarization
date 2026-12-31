import { ItemsApi } from "../../../shared/api/ItemsApi.ts";
import type { RawDocuments } from "../../../shared/types/rawDocuments.ts";
import type { BelongingChangesDto, NewBelongingDto } from "../dto/belonging.ts";

/**
 * Речі домогосподарства (ADR-032). Додавання, зміна лише назви й категорії (`updateItem`),
 * видалення й очікування записів — у базовому `ItemsApi`; `setStatus` належить лише `StockItemsApi`.
 */
export class BelongingsApi extends ItemsApi<NewBelongingDto, BelongingChangesDto> {
  /** Усі `items`: запит за переліком розділів не знав би власних. Запаси відкидає схема (ADR-039). */
  subscribe(
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(this.items(householdId), onChange, onError);
  }
}
