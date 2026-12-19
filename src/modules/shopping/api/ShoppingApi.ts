import {
  doc,
  increment,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { ItemsApi } from "../../../shared/api/ItemsApi.ts";
import type { RawItems } from "../../../shared/types/rawItems.ts";

/** Позиції всіх модулів, які треба купити (REQ-SHOP-01). */
export class ShoppingApi extends ItemsApi {
  private readonly firestore: Firestore;

  constructor(db: Firestore) {
    super(db);
    this.firestore = db;
  }

  async setInCart(
    householdId: string,
    id: string,
    inCart: boolean,
    uid: string,
    shoppingQuantity?: number,
  ): Promise<void> {
    await updateDoc(doc(this.items(householdId), id), {
      inCart,
      ...(shoppingQuantity !== undefined && { shoppingQuantity }),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  }

  async finishShopping(
    householdId: string,
    purchases: readonly { id: string; quantity: number }[],
    uid: string,
  ): Promise<void> {
    const batch = writeBatch(this.firestore);
    for (const { id, quantity } of purchases) {
      batch.update(doc(this.items(householdId), id), {
        status: "ok",
        inCart: false,
        ...(quantity > 0 && { quantity: increment(quantity) }),
        shoppingQuantity: 0,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    }
    await batch.commit();
  }

  subscribe(
    householdId: string,
    onChange: (snapshot: RawItems) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(this.items(householdId), onChange, onError);
  }
}
