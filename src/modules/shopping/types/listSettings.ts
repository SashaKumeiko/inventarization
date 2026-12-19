import type { SortColumn, SortDirection } from "../../../shared/types/tableSort.ts";

/** Вигляд списку покупок на цьому телефоні (REQ-SHOP-02). */
export interface ShoppingListSettings {
  showModule: boolean;
  showPriority: boolean;
  onlyNecessary: boolean;
  showStatus: boolean;
  showCategory: boolean;
  showQuantity: boolean;
  sortBy: SortColumn;
  sortDirection: SortDirection;
}
