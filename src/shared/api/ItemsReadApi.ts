import {
  collection,
  onSnapshot,
  waitForPendingWrites,
  type CollectionReference,
  type Firestore,
  type Query,
} from "firebase/firestore";
import { snapshotOptions } from "../firebase/snapshotOptions.ts";
import type { RawDocuments } from "../types/rawDocuments.ts";

/**
 * Базовий доступ для читання `households/{householdId}/items` і спільних підписок Firestore.
 * Спадкоємці (`ItemsApi`, `TripApi`, `CatalogApi`) отримують `protected readonly db`, шлях до `items`,
 * `waitForPendingWrites` і підписку на довільний запит.
 */
export abstract class ItemsReadApi {
  protected readonly db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
  }

  /** Завершується, коли сервер відповів на всі зроблені досі записи; офлайн — чекає мережі. */
  waitForPendingWrites(): Promise<void> {
    return waitForPendingWrites(this.db);
  }

  protected items(householdId: string): CollectionReference {
    return collection(this.db, "households", householdId, "items");
  }

  /**
   * `includeMetadataChanges` повідомляє й тоді, коли сервер лише підтвердив кеш: інакше store не
   * дізнався б, що порожній список справді порожній.
   */
  protected subscribeToQuery(
    items: Query,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return onSnapshot(
      items,
      { includeMetadataChanges: true },
      (snapshot): void =>
        onChange({
          documents: snapshot.docs.map((item): RawDocuments["documents"][number] => ({
            id: item.id,
            raw: item.data(snapshotOptions),
          })),
          fromCache: snapshot.metadata.fromCache,
        }),
      onError,
    );
  }
}
