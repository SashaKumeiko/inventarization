import {
  addDoc,
  collection,
  doc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  waitForPendingWrites,
  type CollectionReference,
  type DocumentData,
  type FieldValue,
  type Firestore,
  type Query,
  type WithFieldValue,
} from "firebase/firestore";
import type { ItemChanges } from "../types/itemChanges.ts";
import type { ItemDto, NewItemDto } from "../dto/item.ts";
import { snapshotOptions } from "../firebase/snapshotOptions.ts";
import type { RawItems } from "../types/rawItems.ts";
import type { Status } from "../types/status.ts";

/**
 * Спільний доступ до `households/{householdId}/items`: там лежать позиції всіх модулів. Спадкоємець
 * додає лише свій запит. `NewDto` — документ нової позиції, `Changes` — дозволені зміни: позиції
 * запасів (`NewItemDto`, `ItemChanges`) чи речі (ADR-032).
 */
export abstract class ItemsApi<
  NewDto extends DocumentData = NewItemDto,
  Changes extends ItemChanges = ItemChanges,
> {
  private readonly db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
  }

  /**
   * Позиція одразу з'являється в підписці з локального кешу, а проміс завершується лише після
   * відповіді сервера (офлайн — аж коли з'явиться мережа), тож чекати на нього не можна.
   */
  async add(householdId: string, item: NewDto): Promise<void> {
    const document: WithFieldValue<NewDto> & { updatedAt: FieldValue } = {
      ...item,
      updatedAt: serverTimestamp(),
    };
    await addDoc(this.items(householdId), document);
  }

  /**
   * Пише лише змінені поля, щоб не затерти чужих одночасних правок. «Є» знімає відмітку «у кошику»
   * тим самим записом, інакше правила його відхилять (REQ-DATA-08). Проміс — як в `add`.
   */
  async setStatus(
    householdId: string,
    itemId: string,
    status: Status,
    updatedBy: string,
    resetQuantity = false,
  ): Promise<void> {
    const changes: WithFieldValue<Partial<ItemDto>> = {
      status,
      ...(status === "ok" && { inCart: false }),
      ...(status === "urgent" && resetQuantity && { quantity: 0 }),
      updatedAt: serverTimestamp(),
      updatedBy,
    };
    await updateDoc(doc(this.items(householdId), itemId), changes);
  }

  async updateItem(
    householdId: string,
    itemId: string,
    changes: Changes,
    updatedBy: string,
  ): Promise<void> {
    const fields: WithFieldValue<Partial<ItemDto>> = {
      ...changes,
      ...(changes.status === "ok" && { inCart: false }),
      updatedAt: serverTimestamp(),
      updatedBy,
    };
    await updateDoc(doc(this.items(householdId), itemId), fields);
  }

  async deleteItem(householdId: string, itemId: string): Promise<void> {
    await deleteDoc(doc(this.items(householdId), itemId));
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
