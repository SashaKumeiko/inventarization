import { collection } from "firebase/firestore";
import { ItemsReadApi } from "../../../shared/api/ItemsReadApi.ts";
import type { RawDocuments } from "../../../shared/types/rawDocuments.ts";

/**
 * Зміни розділів (`sections`) і категорій (`categories`) домогосподарства (ADR-038). Від
 * `ItemsReadApi` — `db`, очікування записів і підписка на запит.
 */
export class CatalogApi extends ItemsReadApi {
  subscribeSections(
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(
      collection(this.db, "households", householdId, "sections"),
      onChange,
      onError,
    );
  }

  subscribeCategories(
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(
      collection(this.db, "households", householdId, "categories"),
      onChange,
      onError,
    );
  }
}
