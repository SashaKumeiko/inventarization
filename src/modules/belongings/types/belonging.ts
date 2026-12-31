import type { Belonging } from "../entities/belonging.ts";

/** Нова річ для запису: `id` дає Firestore, `updatedAt` — сервер (його ставить api). */
export type NewBelonging = Omit<Belonging, "id" | "updatedAt">;

/** Зміни речі: лише змінені поля (ADR-009); розділ (`module`) незмінний. */
export type BelongingChanges = Partial<Pick<Belonging, "name" | "category">>;

/**
 * Значення форми додавання чи картки речі до перевірки: назва — ще текст поля. Категорія —
 * та, яку показує список; viewmodel приймає лише видиму категорію розділу.
 */
export interface BelongingInput {
  name: string;
  category: string;
}
