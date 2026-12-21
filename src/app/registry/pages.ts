import type { PageId } from "./types.ts";

/**
 * Сторінки меню в порядку пунктів; на кожну модулі й оболонка додають екрани учасника (ADR-030).
 * Звідси виводиться тип `PageId`.
 */
export const PAGE_IDS = ["stocks", "belongings", "trip", "settings"] as const;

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
