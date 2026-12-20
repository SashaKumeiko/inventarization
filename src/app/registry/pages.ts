import type { ModulePageId, PageId } from "./types.ts";

/**
 * Сторінки, у які модулі додають екрани, у порядку пунктів меню; «Налаштування» — екран оболонки.
 * Звідси виводяться типи `ModulePageId` і `PageId` (ADR-030).
 */
export const MODULE_PAGE_IDS = ["stocks", "trip"] as const;

/** Усі сторінки меню в порядку пунктів (ADR-030). */
export const PAGE_IDS: readonly PageId[] = [...MODULE_PAGE_IDS, "settings"];

/** Сторінка з нижньою панеллю: під нею підказка оновлення стоїть над панеллю. */
export const BOTTOM_NAV_PAGE: ModulePageId = "stocks";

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

/** Чи поточний екран — на сторінці з нижньою панеллю. */
export function hasBottomNav(matches: readonly { id: string }[]): boolean {
  return findPage(matches) === BOTTOM_NAV_PAGE;
}
