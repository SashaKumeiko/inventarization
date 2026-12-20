import { ITEM_NAME_MAX_LENGTH } from "../consts/item.ts";
import { PRIORITIES } from "../consts/priority.ts";
import { STATUSES } from "../consts/status.ts";
import { uk } from "../i18n/uk.ts";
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
    statuses: STATUSES.map((value): ItemEditorView["statuses"][number] => ({
      value,
      label: uk.statuses[value],
    })),
    priorities: PRIORITIES.map((value): ItemEditorView["priorities"][number] => ({
      value,
      label: uk.priority[value],
    })),
    nameMaxLength: ITEM_NAME_MAX_LENGTH,
  };
}
