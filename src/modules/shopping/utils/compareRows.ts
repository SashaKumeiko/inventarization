import { compareText } from "../../../shared/utils/compareItems.ts";
import type { ShoppingRow } from "../types/shoppingRow.ts";

/** Категорія за підписом: категорії різних модулів не мають спільного порядку. */
export function byCategory(a: ShoppingRow, b: ShoppingRow): number {
  return compareText(a.categoryLabel, b.categoryLabel);
}

export function byModule(a: ShoppingRow, b: ShoppingRow): number {
  return compareText(a.moduleLabel, b.moduleLabel);
}
