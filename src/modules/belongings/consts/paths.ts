/**
 * Адреса сторінки «Речі»: на неї веде пункт меню, а екран — на перший видимий розділ. Адреси
 * розділів дає `belongingSectionPath`.
 */
export const BELONGINGS_PATH = "/belongings";

/** Маршрут екрана розділу: розділ — параметр адреси. */
export const BELONGINGS_ROUTE = `${BELONGINGS_PATH}/:section?`;
