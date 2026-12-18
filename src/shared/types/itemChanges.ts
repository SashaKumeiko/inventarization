import type { Status } from "./status.ts";

export interface ItemChanges {
  name?: string;
  category?: string;
  status?: Status;
}

export interface ItemEditorValues {
  name: string;
  category: string;
  status: Status;
}
