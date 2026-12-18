import type { Firestore } from "firebase/firestore";
import { InventoryItemsApi } from "../../../shared/api/InventoryItemsApi.ts";

export class GroceriesApi extends InventoryItemsApi {
  constructor(db: Firestore) {
    super(db, "groceries");
  }
}
