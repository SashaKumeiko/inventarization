import type { Firestore } from "firebase/firestore";
import { InventoryItemsApi } from "../../../shared/api/InventoryItemsApi.ts";

export class PharmacyApi extends InventoryItemsApi {
  constructor(db: Firestore) {
    super(db, "pharmacy");
  }
}
