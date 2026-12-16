import type { MODULE_IDS } from "../consts/item.ts";
import type { Status } from "./status.ts";

export type ModuleId = (typeof MODULE_IDS)[number];

/**
 * Позиція будь-якого модуля (`households/{householdId}/items/{id}`). `category` — рядок, бо
 * перелік категорій свій у кожного модуля: його перевіряє модуль і `firestore.rules`.
 * Необов'язкові поля REQ-DATA-06 з'являться після MVP (CHEM-09, CHEM-12).
 */
export interface Item {
  id: string;
  name: string;
  module: ModuleId;
  category: string;
  status: Status;
  updatedAt: Date;
  updatedBy: string;
}

/** Нова позиція для запису: `id` дає Firestore, `updatedAt` — сервер. */
export type NewItem = Omit<Item, "id" | "updatedAt">;
