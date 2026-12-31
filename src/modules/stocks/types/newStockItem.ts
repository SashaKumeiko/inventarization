import type { ItemEditorValues } from "../../../shared/types/itemChanges.ts";

/** Нова позиція для запису: `id` дає Firestore, `updatedAt` — сервер, `inCart` — маппер. */
export interface NewStockItem extends ItemEditorValues {
  /** Розділ. */
  module: string;
  updatedBy: string;
}
