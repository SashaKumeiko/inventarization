import { query, where } from "firebase/firestore";
import { ItemsApi } from "../../../shared/api/ItemsApi.ts";
import type { RawItems } from "../../../shared/types/rawItems.ts";

/** Доступ до позицій хімії. */
export class ChemicalsApi extends ItemsApi {
  subscribe(
    householdId: string,
    onChange: (snapshot: RawItems) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(
      query(this.items(householdId), where("module", "==", "chemicals")),
      onChange,
      onError,
    );
  }
}
