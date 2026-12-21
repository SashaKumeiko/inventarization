import type { ItemChanges, ItemEditorValues } from "../../types/itemChanges.ts";
import type { NewItemDto } from "../../dto/item.ts";
import type { RawDocuments } from "../../types/rawDocuments.ts";
import type { Status } from "../../types/status.ts";

export interface InventoryItem {
  id: string;
  quantity: number | null;
}

export interface NewInventoryItem<Category extends string> extends ItemEditorValues<Category> {
  updatedBy: string;
}

export interface InventoryApi {
  updateItem: (
    householdId: string,
    id: string,
    changes: ItemChanges,
    updatedBy: string,
  ) => Promise<void>;
  deleteItem: (householdId: string, id: string) => Promise<void>;
  add: (householdId: string, item: NewItemDto) => Promise<void>;
  setStatus: (
    householdId: string,
    id: string,
    status: Status,
    updatedBy: string,
    resetQuantity?: boolean,
  ) => Promise<void>;
  subscribe: (
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ) => () => void;
  waitForPendingWrites: () => Promise<void>;
}

export interface InventoryMapper<Item extends InventoryItem, Category extends string> {
  toEntity: (id: string, raw: unknown) => Item | null;
  toDto: (item: NewInventoryItem<Category>) => NewItemDto;
}

export interface InventoryState<Item extends InventoryItem> {
  items: readonly Item[];
  /** Позиції ще не відомі. Разом із `loadFailed` — сервер не відповів вчасно. */
  loading: boolean;
  /** Офлайн-кеш порожній: чи є позиції, знає лише сервер. */
  awaitingServer: boolean;
  loadFailed: boolean;
  /** Назва останньої позиції, яку сервер відмовився зберегти. */
  rejectedName: string | null;
  /** Позиція, статус якої сервер відмовився змінити. */
  rejectedStatusId: string | null;
  editFailed: boolean;
}
