import type { ModuleId } from "../types/module.ts";
import type { Status } from "../types/status.ts";
import type { Priority } from "../types/priority.ts";

/**
 * Запас будь-якого розділу (`households/{householdId}/items/{id}`), розділ — `module`. `category` —
 * рядок, бо перелік категорій кожного розділу дає каталог (ADR-038); запис перевіряє `firestore.rules`.
 * Необов'язкові поля REQ-DATA-06 з'являться після MVP (CHEM-09, CHEM-12).
 */
export interface Item {
  id: string;
  name: string;
  module: ModuleId;
  category: string;
  status: Status;
  priority: Priority;
  /** Кількість у довільних одиницях. Старі позиції без значення мають null. */
  quantity: number | null;
  /** Кількість для поточної покупки, яка додається до запасу після завершення. */
  shoppingQuantity: number;
  /** Спільна відмітка «у кошику» в списку покупок; статус `ok` її знімає (REQ-DATA-08). */
  inCart: boolean;
  updatedAt: Date;
  updatedBy: string;
}
