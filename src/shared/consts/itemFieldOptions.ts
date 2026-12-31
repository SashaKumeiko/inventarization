import { uk } from "../i18n/uk.ts";
import type { ItemEditorView } from "../types/itemEditor.ts";
import { PRIORITIES } from "./priority.ts";
import { STATUSES } from "./status.ts";

/** Варіанти статусу в картці позиції й у формі додавання. */
export const STATUS_OPTIONS: ItemEditorView["statuses"] = STATUSES.map(
  (value): ItemEditorView["statuses"][number] => ({ value, label: uk.statuses[value] }),
);

/** Варіанти потреби в картці позиції й у формі додавання. */
export const PRIORITY_OPTIONS: ItemEditorView["priorities"] = PRIORITIES.map(
  (value): ItemEditorView["priorities"][number] => ({ value, label: uk.priority[value] }),
);
