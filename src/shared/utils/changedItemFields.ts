import type { ItemChanges, ItemEditorValues } from "../types/itemChanges.ts";

/** Повертає лише змінені поля. Перехід у «Немає» обнуляє задану кількість. */
export function changedItemFields(previous: ItemEditorValues, next: ItemEditorValues): ItemChanges {
  const resetQuantity =
    next.status === "urgent" && previous.status !== "urgent" && previous.quantity !== null;
  return {
    ...(previous.name !== next.name && { name: next.name }),
    ...(previous.category !== next.category && { category: next.category }),
    ...(previous.status !== next.status && { status: next.status }),
    ...(previous.priority !== next.priority && { priority: next.priority }),
    ...(resetQuantity
      ? { quantity: 0 }
      : previous.quantity !== next.quantity
        ? { quantity: next.quantity }
        : {}),
  };
}
