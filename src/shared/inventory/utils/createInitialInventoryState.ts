import type { InventoryItem, InventoryState } from "../types/inventory.ts";

/** Функція, а не константа: стан узагальнений за `Item`, тож кожен store бере свіжий типізований екземпляр. */
export function createInitialInventoryState<Item extends InventoryItem>(): InventoryState<Item> {
  return {
    items: [],
    loading: true,
    awaitingServer: false,
    loadFailed: false,
    rejectedName: null,
    rejectedStatusId: null,
    editFailed: false,
  };
}
