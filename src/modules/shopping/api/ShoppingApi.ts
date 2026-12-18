import { query, where } from "firebase/firestore";
import { ItemsApi } from "../../../shared/api/ItemsApi.ts";
import type { RawItems } from "../../../shared/types/rawItems.ts";
import { SHOPPING_STATUSES } from "../consts/shoppingStatuses.ts";

/** Позиції всіх модулів, які треба купити (REQ-SHOP-01). */
export class ShoppingApi extends ItemsApi {
  subscribe(
    householdId: string,
    onChange: (snapshot: RawItems) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(
      query(this.items(householdId), where("status", "in", SHOPPING_STATUSES)),
      onChange,
      onError,
    );
  }
}
