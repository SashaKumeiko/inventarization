import type { Column, SortDirection as Directions } from "../consts/tableSort.ts";

/** Стовпці, доступні для сортування. */
export type SortColumn =
  | typeof Column.Name
  | typeof Column.Status
  | typeof Column.Category
  | typeof Column.Priority
  | typeof Column.Module;

/** Напрям сортування; значення — як в `aria-sort`. */
export type SortDirection = (typeof Directions)[keyof typeof Directions];
