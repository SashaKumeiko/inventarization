import {
  addDoc,
  collection,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  type CollectionReference,
} from "firebase/firestore";
import { ItemsReadApi } from "../../../shared/api/ItemsReadApi.ts";
import type { RawDocuments } from "../../../shared/types/rawDocuments.ts";
import type { NewSectionDto, SectionChangesDto } from "../dto/catalog.ts";

/**
 * Зміни розділів (`sections`) і категорій (`categories`) домогосподарства (ADR-038). Від
 * `ItemsReadApi` — `db`, шлях до `items`, очікування записів і підписка на запит. Запис одразу
 * з'являється в підписці з локального кешу, а проміс завершується лише після відповіді сервера.
 */
export class CatalogApi extends ItemsReadApi {
  subscribeSections(
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(this.sections(householdId), onChange, onError);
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

  /** Усі позиції: екран «Розділи й категорії» показує їх кількість. */
  subscribeItems(
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(this.items(householdId), onChange, onError);
  }

  /** Власний розділ; id — автоматичний, інших правила не приймають (ADR-038). */
  async createSection(householdId: string, section: NewSectionDto): Promise<void> {
    await addDoc(this.sections(householdId), { ...section, updatedAt: serverTimestamp() });
  }

  /** Зміни вбудованого розділу: документа може ще не бути. */
  async mergeSection(
    householdId: string,
    sectionId: string,
    changes: SectionChangesDto,
    updatedBy: string,
  ): Promise<void> {
    await setDoc(
      doc(this.sections(householdId), sectionId),
      { ...changes, updatedAt: serverTimestamp(), updatedBy },
      { merge: true },
    );
  }

  /** Зміни власного розділу: видалений іншим учасником не з'явиться знову, сервер відмовить. */
  async updateSection(
    householdId: string,
    sectionId: string,
    changes: SectionChangesDto,
    updatedBy: string,
  ): Promise<void> {
    await updateDoc(doc(this.sections(householdId), sectionId), {
      ...changes,
      updatedAt: serverTimestamp(),
      updatedBy,
    });
  }

  private sections(householdId: string): CollectionReference {
    return collection(this.db, "households", householdId, "sections");
  }
}
