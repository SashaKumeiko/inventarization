import { ITEM_NAME_MAX_LENGTH } from "../consts/item.ts";
import { uk } from "../i18n/uk.ts";
import type { ItemEditorInput, ItemEditorValues } from "../types/itemChanges.ts";
import { parseQuantity } from "./quantity.ts";

interface NameMessages {
  nameRequired: string;
  nameTooLong: string;
}

/**
 * Помилка назви, уже без пробілів по краях: обов'язкова й не довша за `maxLength` (за
 * замовчуванням — межа назви позиції); інакше `null`.
 */
export function itemNameError(
  name: string,
  messages: NameMessages,
  maxLength: number = ITEM_NAME_MAX_LENGTH,
): string | null {
  if (!name) return messages.nameRequired;
  if (Array.from(name).length > maxLength) return messages.nameTooLong;
  return null;
}

/**
 * Спільні правила картки й форми додавання: назва (обов'язкова, не довша за межу), потім кількість.
 * Повертає текст помилки або підготовлені значення.
 */
export function validateItemFields<Category extends string>(
  values: ItemEditorInput<Category>,
  messages: NameMessages,
): ItemEditorValues<Category> | string {
  const name = values.name.trim();
  const nameError = itemNameError(name, messages);
  if (nameError !== null) return nameError;
  const quantity = parseQuantity(values.quantity);
  if (quantity === undefined) return uk.itemEditor.quantityInvalid;
  return { ...values, name, quantity };
}

/** Як `validateItemFields`, але ще й з категорією зі списку: для невідомої — null. */
export function validateItemInput(
  values: ItemEditorInput,
  categories: readonly string[],
  messages: NameMessages,
): ItemEditorValues | string | null {
  const validated = validateItemFields(values, messages);
  if (typeof validated === "string") return validated;
  return categories.includes(values.category) ? validated : null;
}
