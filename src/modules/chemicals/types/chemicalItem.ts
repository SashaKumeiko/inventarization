import type { ChemicalItem } from "../entities/chemicalItem.ts";

/** Нова позиція хімії для запису: `id` дає Firestore, `updatedAt` — сервер (його ставить api). */
export type NewChemicalItem = Omit<ChemicalItem, "id" | "updatedAt">;
