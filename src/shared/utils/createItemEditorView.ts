import { ITEM_NAME_MAX_LENGTH } from "../consts/item.ts";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "../consts/itemFieldOptions.ts";
import type { ItemEditorValues } from "../types/itemChanges.ts";
import type { ItemEditorView } from "../types/itemEditor.ts";

export function createItemEditorView(
  item: ItemEditorValues & { id: string },
  categories: readonly { value: string; label: string }[],
): ItemEditorView {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    status: item.status,
    priority: item.priority,
    quantity: item.quantity,
    categories,
    statuses: STATUS_OPTIONS,
    priorities: PRIORITY_OPTIONS,
    nameMaxLength: ITEM_NAME_MAX_LENGTH,
  };
}
