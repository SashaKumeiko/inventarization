import type { Belonging } from "../entities/belonging.ts";
import type { BelongingCategory } from "./sections.ts";

/** Нова річ для запису: `id` дає Firestore, `updatedAt` — сервер (його ставить api). */
export type NewBelonging = Omit<Belonging, "id" | "updatedAt">;

/** Зміни речі: лише змінені поля (ADR-009); розділ (`module`) незмінний. */
export type BelongingChanges = Partial<Pick<Belonging, "name" | "category">>;

/**
 * Значення форми додавання чи картки речі до перевірки: назва — ще текст поля. Категорію viewmodel
 * приймає лише з розділу речі.
 */
export interface BelongingInput {
  name: string;
  category: BelongingCategory;
}
