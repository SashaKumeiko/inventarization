import type { ItemEditorValues } from "../../../shared/types/itemChanges.ts";
import type { ModuleId } from "../../../shared/types/module.ts";

/** Нова позиція для запису: `id` дає Firestore, `updatedAt` — сервер, `inCart` — маппер. */
export interface NewStockItem extends ItemEditorValues {
  /** Розділ. */
  module: ModuleId;
  updatedBy: string;
}
