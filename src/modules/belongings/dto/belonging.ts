import type { BelongingSchema } from "../schemas/belonging.ts";

/** Документ речі так, як він лежить у Firestore (`updatedAt` — `Timestamp`). */
export type BelongingDto = (typeof BelongingSchema)["Encoded"];

/**
 * Документ нової речі без службового часу: `updatedAt: serverTimestamp()` ставить api. Статусу
 * тип не приймає (`status?: never` зі схеми).
 */
export type NewBelongingDto = Omit<BelongingDto, "updatedAt">;

/** Зміни документа речі: лише назва й категорія; розділ (`module`) незмінний. */
export type BelongingChangesDto = Partial<Pick<BelongingDto, "name" | "category">>;
