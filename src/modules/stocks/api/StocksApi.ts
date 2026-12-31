import { StockItemsApi } from "../../../shared/api/StockItemsApi.ts";
import type { RawDocuments } from "../../../shared/types/rawDocuments.ts";

/** Доступ до запасів усіх розділів; записи — у базовому `StockItemsApi`. */
export class StocksApi extends StockItemsApi {
  /** Усі `items`: запит за переліком розділів не знав би власних. Речі відкидає схема (ADR-040). */
  subscribe(
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(this.items(householdId), onChange, onError);
  }
}
