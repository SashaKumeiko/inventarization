import type { SortColumn, SortDirection } from "../../../shared/types/tableSort.ts";

/** Вигляд таблиці на цьому телефоні (REQ-CHEM-07). */
export interface ListSettings {
  showCategory: boolean;
  sortBy: SortColumn;
  sortDirection: SortDirection;
}
