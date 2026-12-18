import type { ItemEditorValues } from "../types/itemChanges.ts";
import type { Status } from "../types/status.ts";

export interface ItemEditorView extends ItemEditorValues {
  id: string;
  categories: readonly { value: string; label: string }[];
  statuses: readonly { value: Status; label: string }[];
  nameMaxLength: number;
}
