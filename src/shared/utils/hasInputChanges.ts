import type { ItemEditorInput } from "../types/itemChanges.ts";

/** Чи відрізняється хоч одне поле форми позиції від початкового значення: тоді «Зберегти» активна. */
export function hasInputChanges(initial: ItemEditorInput, current: ItemEditorInput): boolean {
  return (
    initial.name !== current.name ||
    initial.category !== current.category ||
    initial.status !== current.status ||
    initial.priority !== current.priority ||
    initial.quantity !== current.quantity
  );
}
