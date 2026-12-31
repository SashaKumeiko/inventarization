import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type CollectionReference,
  type DocumentReference,
} from "firebase/firestore";
import { ItemsReadApi } from "../../../shared/api/ItemsReadApi.ts";
import type { RawDocuments } from "../../../shared/types/rawDocuments.ts";
import { OTHER_CATEGORY_ID } from "../consts/defaultCategories.ts";
import type {
  CategoryChangesDto,
  NewCategoryDto,
  NewSectionDto,
  SectionChangesDto,
} from "../dto/catalog.ts";
import type { CategoryRemoval } from "../types/categoryRemoval.ts";
import type { OrderWrite } from "../types/order.ts";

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
    return this.subscribeToQuery(this.categories(householdId), onChange, onError);
  }

  /** Усі позиції: екран «Розділи й категорії» рахує їх, переводить в «Інше» й шукає без розділу. */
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

  /** Одним batch: власний розділ і документи його категорій (`{sectionId}_{categoryId}`). */
  async deleteSection(
    householdId: string,
    sectionId: string,
    categoryDocumentIds: readonly string[],
  ): Promise<void> {
    const batch = writeBatch(this.db);
    batch.delete(doc(this.sections(householdId), sectionId));
    for (const id of categoryDocumentIds) {
      batch.delete(doc(this.categories(householdId), id));
    }
    await batch.commit();
  }

  /** Порядок розділів одним batch: вбудований — `merge`, власний — лише наявний. */
  async setSectionOrders(
    householdId: string,
    orders: readonly OrderWrite[],
    updatedBy: string,
  ): Promise<void> {
    await this.setOrders(orders, updatedBy, (id): DocumentReference =>
      doc(this.sections(householdId), id),
    );
  }

  /** Те саме для категорій розділу. */
  async setCategoryOrders(
    householdId: string,
    sectionId: string,
    orders: readonly OrderWrite[],
    updatedBy: string,
  ): Promise<void> {
    await this.setOrders(
      orders,
      updatedBy,
      (id): DocumentReference => this.category(householdId, sectionId, id),
      { sectionId },
    );
  }

  async deleteItem(householdId: string, itemId: string): Promise<void> {
    await deleteDoc(doc(this.items(householdId), itemId));
  }

  /** Власна категорія; id — автоматичний, як у розділу. */
  async createCategory(householdId: string, category: NewCategoryDto): Promise<void> {
    const { id } = doc(this.categories(householdId));
    await setDoc(this.category(householdId, category.sectionId, id), {
      ...category,
      updatedAt: serverTimestamp(),
    });
  }

  /** Зміни вбудованої категорії чи «Інше»: документа може ще не бути, а `sectionId` обов'язковий. */
  async mergeCategory(
    householdId: string,
    sectionId: string,
    categoryId: string,
    changes: CategoryChangesDto,
    updatedBy: string,
  ): Promise<void> {
    await setDoc(
      this.category(householdId, sectionId, categoryId),
      { sectionId, ...changes, updatedAt: serverTimestamp(), updatedBy },
      { merge: true },
    );
  }

  /** Зміни власної категорії: видаленої не воскрешають, як і в розділу. */
  async updateCategory(
    householdId: string,
    sectionId: string,
    categoryId: string,
    changes: CategoryChangesDto,
    updatedBy: string,
  ): Promise<void> {
    await updateDoc(this.category(householdId, sectionId, categoryId), {
      ...changes,
      updatedAt: serverTimestamp(),
      updatedBy,
    });
  }

  /** Одним batch: позиції — в «Інше», вбудована категорія ховається, власна видаляється. */
  async removeCategory(
    householdId: string,
    { sectionId, categoryId, builtIn, itemIds }: CategoryRemoval,
    updatedBy: string,
  ): Promise<void> {
    const batch = writeBatch(this.db);
    const stamp = { updatedAt: serverTimestamp(), updatedBy };
    for (const itemId of itemIds) {
      batch.update(doc(this.items(householdId), itemId), { category: OTHER_CATEGORY_ID, ...stamp });
    }
    const category = this.category(householdId, sectionId, categoryId);
    if (builtIn) {
      batch.set(category, { sectionId, hidden: true, ...stamp }, { merge: true });
    } else {
      batch.delete(category);
    }
    await batch.commit();
  }

  /** `builtInFields` — обов'язкові поля документа вбудованого: його може ще не бути. */
  private async setOrders(
    orders: readonly OrderWrite[],
    updatedBy: string,
    reference: (id: string) => DocumentReference,
    builtInFields: { sectionId?: string } = {},
  ): Promise<void> {
    const batch = writeBatch(this.db);
    for (const { id, order, builtIn } of orders) {
      const changes = { order, updatedAt: serverTimestamp(), updatedBy };
      if (builtIn) {
        batch.set(reference(id), { ...builtInFields, ...changes }, { merge: true });
      } else {
        batch.update(reference(id), changes);
      }
    }
    await batch.commit();
  }

  private categories(householdId: string): CollectionReference {
    return collection(this.db, "households", householdId, "categories");
  }

  private category(householdId: string, sectionId: string, categoryId: string): DocumentReference {
    return doc(this.categories(householdId), `${sectionId}_${categoryId}`);
  }

  private sections(householdId: string): CollectionReference {
    return collection(this.db, "households", householdId, "sections");
  }
}
