import { query, where, type Firestore } from "firebase/firestore";
import type { ModuleId } from "../types/module.ts";
import type { RawDocuments } from "../types/rawDocuments.ts";
import { StockItemsApi } from "./StockItemsApi.ts";

/** Позиції одного модуля запасів. */
export class InventoryItemsApi extends StockItemsApi {
  private readonly module: ModuleId;

  constructor(db: Firestore, module: ModuleId) {
    super(db);
    this.module = module;
  }

  subscribe(
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(
      query(this.items(householdId), where("module", "==", this.module)),
      onChange,
      onError,
    );
  }
}
