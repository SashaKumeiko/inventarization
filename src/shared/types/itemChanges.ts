import type { Status } from "./status.ts";
import type { Priority } from "./priority.ts";

export interface ItemChanges {
  name?: string;
  category?: string;
  status?: Status;
  priority?: Priority;
  quantity?: number | null;
  shoppingQuantity?: number;
  inCart?: boolean;
}

export interface ItemEditorValues {
  name: string;
  category: string;
  status: Status;
  priority: Priority;
  quantity: number | null;
}

export interface ItemEditorInput extends Omit<ItemEditorValues, "quantity"> {
  quantity: string;
}
