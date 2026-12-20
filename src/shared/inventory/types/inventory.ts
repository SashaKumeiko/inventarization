import type { ItemChanges } from "../../types/itemChanges.ts";
import type { NewItemDto } from "../../dto/item.ts";
import type { RawItems } from "../../types/rawItems.ts";
import type { Priority } from "../../types/priority.ts";
import type { Status } from "../../types/status.ts";

export interface InventoryItem {
  id: string;
  quantity: number | null;
}

export interface NewInventoryItem<Category extends string> {
  name: string;
  category: Category;
  status: Status;
  priority: Priority;
  quantity: number | null;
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
    onChange: (snapshot: RawItems) => void,
    onError: (error: unknown) => void,
  ) => () => void;
  waitForPendingWrites: () => Promise<void>;
}

export interface InventoryMapper<Item extends InventoryItem, Category extends string> {
  toEntity: (id: string, raw: unknown) => Item | null;
  toDto: (item: NewInventoryItem<Category>) => NewItemDto;
}
