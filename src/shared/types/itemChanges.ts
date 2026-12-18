import type { Status } from "./status.ts";

export interface ItemChanges {
  name?: string;
  category?: string;
  status?: Status;
  quantity?: number | null;
  shoppingQuantity?: number;
  inCart?: boolean;
}

export interface ItemEditorValues {
  name: string;
  category: string;
  status: Status;
  quantity: number | null;
}

export interface ItemEditorInput extends Omit<ItemEditorValues, "quantity"> {
  quantity: string;
}
