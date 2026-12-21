import { query, where } from "firebase/firestore";
import { StockItemsApi } from "../../../shared/api/StockItemsApi.ts";
import type { RawDocuments } from "../../../shared/types/rawDocuments.ts";

/** Доступ до позицій хімії. */
export class ChemicalsApi extends StockItemsApi {
  subscribe(
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(
      query(this.items(householdId), where("module", "==", "chemicals")),
      onChange,
      onError,
    );
  }
}
