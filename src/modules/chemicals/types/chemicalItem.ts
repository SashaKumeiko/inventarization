import type { ChemicalItem } from "../entities/chemicalItem.ts";

/**
 * Нова позиція хімії для запису: `id` дає Firestore, `updatedAt` — сервер (його ставить api),
 * `inCart` — маппер: нова позиція завжди не в кошику.
 */
export type NewChemicalItem = Omit<
  ChemicalItem,
  "id" | "inCart" | "updatedAt" | "quantity" | "shoppingQuantity" | "priority"
>;
