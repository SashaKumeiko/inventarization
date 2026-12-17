import {
  addDoc,
  collection,
  onSnapshot,
  serverTimestamp,
  waitForPendingWrites,
  type CollectionReference,
  type Firestore,
  type Query,
  type WithFieldValue,
} from "firebase/firestore";
import type { ItemDto, NewItemDto } from "../dto/item.ts";
import { snapshotOptions } from "../firebase/snapshotOptions.ts";
import type { RawItems } from "../types/rawItems.ts";

/**
 * Спільний доступ до `households/{householdId}/items`: там лежать позиції всіх модулів. Спадкоємець
 * додає лише свій запит.
 */
export abstract class ItemsApi {
  private readonly db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
  }

  /**
   * Позиція одразу з'являється в підписці з локального кешу, а проміс завершується лише після
   * відповіді сервера (офлайн — аж коли з'явиться мережа), тож чекати на нього не можна.
   */
  async add(householdId: string, item: NewItemDto): Promise<void> {
    const document: WithFieldValue<ItemDto> = { ...item, updatedAt: serverTimestamp() };
    await addDoc(this.items(householdId), document);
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
    onChange: (snapshot: RawItems) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return onSnapshot(
      items,
      { includeMetadataChanges: true },
      (snapshot): void =>
        onChange({
          documents: snapshot.docs.map((item): RawItems["documents"][number] => ({
            id: item.id,
            raw: item.data(snapshotOptions),
          })),
          fromCache: snapshot.metadata.fromCache,
        }),
      onError,
    );
  }
}
