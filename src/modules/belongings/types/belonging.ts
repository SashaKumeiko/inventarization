import type { Belonging } from "../entities/belonging.ts";

/** Нова річ для запису: `id` дає Firestore, `updatedAt` — сервер (його ставить api). */
export type NewBelonging = Omit<Belonging, "id" | "updatedAt">;

/** Зміни речі: лише змінені поля (ADR-009); розділ (`module`) незмінний. */
export type BelongingChanges = Partial<Pick<Belonging, "name" | "category">>;
