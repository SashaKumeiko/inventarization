import { doc, serverTimestamp, updateDoc, type WithFieldValue } from "firebase/firestore";
import type { ItemDto } from "../dto/item.ts";
import type { Status } from "../types/status.ts";
import { ItemsApi } from "./ItemsApi.ts";

/**
 * Доступ до позицій запасів (хімія, аптечка, продукти, покупки): додає `setStatus`, якого немає в
 * `ItemsApi`, щоб речі (`BelongingsApi`) не успадковували непотрібний їм метод.
 */
export abstract class StockItemsApi extends ItemsApi {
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
}
