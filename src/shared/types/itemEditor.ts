import type { ItemEditorValues } from "../types/itemChanges.ts";
import type { Priority } from "../types/priority.ts";
import type { Status } from "../types/status.ts";

export interface ItemEditorView extends ItemEditorValues {
  id: string;
  categories: readonly { value: string; label: string }[];
  statuses: readonly { value: Status; label: string }[];
  priorities: readonly { value: Priority; label: string }[];
  nameMaxLength: number;
}
