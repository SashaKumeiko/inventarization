import { query, where } from "firebase/firestore";
import type { ModuleId } from "../types/module.ts";
import type { RawItems } from "../types/rawItems.ts";
import { ItemsApi } from "./ItemsApi.ts";
import type { Firestore } from "firebase/firestore";

/** Позиції одного модуля запасів. */
export class InventoryItemsApi extends ItemsApi {
  private readonly module: ModuleId;

  constructor(db: Firestore, module: ModuleId) {
    super(db);
    this.module = module;
  }

  subscribe(
    householdId: string,
    onChange: (snapshot: RawItems) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(
      query(this.items(householdId), where("module", "==", this.module)),
      onChange,
      onError,
    );
  }
}
