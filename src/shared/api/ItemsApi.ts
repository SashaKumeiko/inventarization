import {
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
  type DocumentData,
  type FieldValue,
  type WithFieldValue,
} from "firebase/firestore";
import type { ItemDto, NewItemDto } from "../dto/item.ts";
import type { ItemChanges } from "../types/itemChanges.ts";
import { ItemsReadApi } from "./ItemsReadApi.ts";

/**
 * Спільний доступ до запису позицій `households/{householdId}/items`. `NewDto` — документ нової
 * позиції, `Changes` — дозволені зміни: позиції запасів (`NewItemDto`, `ItemChanges`) чи речі
 * (ADR-032). Для зміни статусу запасів є `StockItemsApi`.
 */
export abstract class ItemsApi<
  // Параметри потрібні спадкоємцям (напр. BelongingsApi) для строгих типів add() і updateItem().
  // oxlint-disable-next-line typescript/no-unnecessary-type-parameters
  NewDto extends DocumentData = NewItemDto,
  // oxlint-disable-next-line typescript/no-unnecessary-type-parameters
  Changes extends ItemChanges = ItemChanges,
> extends ItemsReadApi {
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
}
