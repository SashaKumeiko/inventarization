import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type CollectionReference,
  type DocumentReference,
  type WriteBatch,
} from "firebase/firestore";
import { ItemsReadApi } from "../../../shared/api/ItemsReadApi.ts";
import type { RawDocuments } from "../../../shared/types/rawDocuments.ts";
import type { NewTripEntryDto, NewTripListDto, TripEntryChangesDto } from "../dto/trip.ts";
import type { TripEntryStatus } from "../types/entryStatus.ts";
import { tripEntryId } from "../utils/entryId.ts";

/** Список, який треба видалити разом з усіма його записами одним batch. */
export interface TripListDeletion {
  listId: string;
  /** Id усіх документів `tripEntries` списку, зокрема пошкоджених. */
  entryIds: readonly string[];
}

/**
 * Списки валізи (`tripLists`), їх позиції (`tripEntries`) і всі позиції `items`, на які вони
 * посилаються (ADR-034). Від `ItemsReadApi` — `db`, шлях до `items`, очікування записів і підписка
 * на запит; запис позицій «Валізі» не потрібен. Записи кількох документів — одним batch.
 */
export class TripApi extends ItemsReadApi {
  subscribeItems(
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(this.items(householdId), onChange, onError);
  }

  subscribeLists(
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(this.lists(householdId), onChange, onError);
  }

  subscribeEntries(
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(this.entries(householdId), onChange, onError);
  }

  /** Id нового списку відомий одразу, ще до запису: його можна вибрати, не чекаючи сервера. */
  newListId(householdId: string): string {
    return doc(this.lists(householdId)).id;
  }

  /**
   * Як і всі записи тут, з'являється в підписці з локального кешу, а проміс завершується лише після
   * відповіді сервера (офлайн — коли з'явиться мережа).
   */
  async createList(householdId: string, listId: string, list: NewTripListDto): Promise<void> {
    await setDoc(doc(this.lists(householdId), listId), {
      ...list,
      updatedAt: serverTimestamp(),
    });
  }

  /**
   * Створює новий активний список і копіює в нього передані записи одним batch (працює й офлайн).
   * Потребує `existsAfter`/`getAfter` у `firestore.rules`.
   */
  async copyList(
    householdId: string,
    listId: string,
    list: NewTripListDto,
    entries: readonly NewTripEntryDto[],
  ): Promise<void> {
    const batch = writeBatch(this.db);
    batch.set(doc(this.lists(householdId), listId), {
      ...list,
      updatedAt: serverTimestamp(),
    });
    for (const entry of entries) {
      batch.set(this.entry(householdId, tripEntryId(entry.listId, entry.itemId)), {
        ...entry,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }

  async renameList(householdId: string, listId: string, name: string, uid: string): Promise<void> {
    await updateDoc(doc(this.lists(householdId), listId), {
      name,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  }

  /** Архівує список; `replaced` — найстаріший архівний, що видаляється тим самим batch. */
  async archiveList(
    householdId: string,
    listId: string,
    uid: string,
    replaced: TripListDeletion | null,
  ): Promise<void> {
    const batch = writeBatch(this.db);
    batch.update(doc(this.lists(householdId), listId), {
      archivedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
    if (replaced) {
      this.deleteListIn(batch, householdId, replaced);
    }
    await batch.commit();
  }

  async unarchiveList(householdId: string, listId: string, uid: string): Promise<void> {
    await updateDoc(doc(this.lists(householdId), listId), {
      archivedAt: null,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  }

  async deleteList(householdId: string, deletion: TripListDeletion): Promise<void> {
    const batch = writeBatch(this.db);
    this.deleteListIn(batch, householdId, deletion);
    await batch.commit();
  }

  /** Записує позиції цілком: та, що вже була в списку, стає новою («взяти», нова кількість). */
  async setEntries(householdId: string, entries: readonly NewTripEntryDto[]): Promise<void> {
    const batch = writeBatch(this.db);
    for (const entry of entries) {
      batch.set(this.entry(householdId, tripEntryId(entry.listId, entry.itemId)), {
        ...entry,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }

  /** Лише змінені поля (ADR-009). */
  async updateEntry(
    householdId: string,
    entryId: string,
    changes: TripEntryChangesDto,
    uid: string,
  ): Promise<void> {
    await updateDoc(this.entry(householdId, entryId), {
      ...changes,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  }

  /** Той самий статус кільком записам одним batch (REQ-TRIP-09). */
  async setEntriesStatus(
    householdId: string,
    entryIds: readonly string[],
    status: TripEntryStatus,
    uid: string,
  ): Promise<void> {
    const batch = writeBatch(this.db);
    for (const entryId of entryIds) {
      batch.update(this.entry(householdId, entryId), {
        status,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    }
    await batch.commit();
  }

  async deleteEntry(householdId: string, entryId: string): Promise<void> {
    await deleteDoc(this.entry(householdId, entryId));
  }

  private deleteListIn(batch: WriteBatch, householdId: string, deletion: TripListDeletion): void {
    batch.delete(doc(this.lists(householdId), deletion.listId));
    for (const entryId of deletion.entryIds) {
      batch.delete(this.entry(householdId, entryId));
    }
  }

  private lists(householdId: string): CollectionReference {
    return collection(this.db, "households", householdId, "tripLists");
  }

  private entries(householdId: string): CollectionReference {
    return collection(this.db, "households", householdId, "tripEntries");
  }

  private entry(householdId: string, entryId: string): DocumentReference {
    return doc(this.entries(householdId), entryId);
  }
}
