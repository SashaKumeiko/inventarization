import type { ItemChanges, ItemEditorValues } from "../types/itemChanges.ts";

/** Повертає лише поля, які користувач змінив. */
export function changedItemFields(previous: ItemEditorValues, next: ItemEditorValues): ItemChanges {
  return {
    ...(previous.name !== next.name && { name: next.name }),
    ...(previous.category !== next.category && { category: next.category }),
    ...(previous.status !== next.status && { status: next.status }),
  };
}
