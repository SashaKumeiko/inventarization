import { ITEM_NAME_MAX_LENGTH } from "../consts/item.ts";
import { uk } from "../i18n/uk.ts";
import type { ItemEditorInput, ItemEditorValues } from "../types/itemChanges.ts";
import { parseQuantity } from "./quantity.ts";

/** Повертає текст помилки, null для невідомої категорії або підготовлені значення. */
export function validateItemInput(
  values: ItemEditorInput,
  categories: readonly string[],
  messages: { nameRequired: string; nameTooLong: string },
): ItemEditorValues | string | null {
  const name = values.name.trim();
  const quantity = parseQuantity(values.quantity);
  if (quantity === undefined) return uk.itemEditor.quantityInvalid;
  if (!name) return messages.nameRequired;
  if (Array.from(name).length > ITEM_NAME_MAX_LENGTH) return messages.nameTooLong;
  if (!categories.includes(values.category)) return null;
  return { ...values, name, quantity };
}
