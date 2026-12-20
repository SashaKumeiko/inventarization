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

export interface ItemEditorValues<Category extends string = string> {
  name: string;
  category: Category;
  status: Status;
  priority: Priority;
  quantity: number | null;
}

/** Поля під назвою в картці позиції й у формі додавання; кількість — ще текст поля. */
export interface ItemFieldsValues<Category extends string = string> extends Omit<
  ItemEditorValues<Category>,
  "name" | "quantity"
> {
  quantity: string;
}

/** Значення картки позиції чи форми додавання до перевірки. */
export interface ItemEditorInput<
  Category extends string = string,
> extends ItemFieldsValues<Category> {
  name: string;
}
