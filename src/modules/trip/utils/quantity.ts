import { TRIP_ENTRY_QUANTITY_MAX } from "../consts/limits.ts";

/** Кількість «скільки взяти» з поля: ціле від 1 до межі store; інакше `null`. */
export function parseTripQuantity(text: string): number | null {
  const value = text.trim();
  if (!/^\d+$/.test(value)) return null;
  const quantity = Number(value);
  return quantity >= 1 && quantity <= TRIP_ENTRY_QUANTITY_MAX ? quantity : null;
}
