import type { PageId } from "./types.ts";

/**
 * Сторінки, у які модулі додають екрани, у порядку пунктів меню; «Налаштування» — екран оболонки.
 * Звідси виводяться типи `ModulePageId` і `PageId` (ADR-030).
 */
export const MODULE_PAGE_IDS = ["stocks", "belongings", "trip"] as const;

/** Усі сторінки меню в порядку пунктів (ADR-030). */
export const PAGE_IDS: readonly PageId[] = [...MODULE_PAGE_IDS, "settings"];

/** `id` маршруту-сторінки в дереві `composition/appRoutes.tsx`. */
export function pageRouteId(page: PageId): string {
  return `page-${page}`;
}

/**
 * Сторінка поточного екрана за маршрутами, які компонент бере з `useMatches()` (ADR-028);
 * `null` — екран поза меню (вхід, онбординг).
 */
export function findPage(matches: readonly { id: string }[]): PageId | null {
  return (
    PAGE_IDS.find((page): boolean =>
      matches.some((match): boolean => match.id === pageRouteId(page)),
    ) ?? null
  );
}
