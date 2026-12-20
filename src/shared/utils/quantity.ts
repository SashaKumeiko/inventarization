import { ITEM_QUANTITY_MAX } from "../consts/item.ts";

/** Порожнє поле означає відсутність кількості. */
export function parseQuantity(input: string): number | null | undefined {
  const value = input.trim();
  if (!value) {
    return null;
  }
  if (!/^\d+(?:[.,]\d+)?$/.test(value)) {
    return undefined;
  }
  const quantity = Number(value.replace(",", "."));
  return Number.isFinite(quantity) && quantity <= ITEM_QUANTITY_MAX ? quantity : undefined;
}

const formatter = new Intl.NumberFormat("uk", { maximumFractionDigits: 20 });

export function formatQuantity(quantity: number | null): string {
  return quantity === null ? "—" : formatter.format(quantity);
}
