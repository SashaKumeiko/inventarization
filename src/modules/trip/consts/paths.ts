import { TRIP_ROAD_SECTION } from "./sections.ts";

/** Адреса сторінки «Валіза»; адреси розділів дає `tripSectionPath`. */
export const TRIP_PATH = "/trip";

/**
 * Маршрут сторінки: розділ — параметр адреси (як у «Речах», ADR-033). Без розділу чи з невідомим
 * екран веде на «В дорогу».
 */
export const TRIP_ROUTE = `${TRIP_PATH}/:section?`;

/** «В дорогу»: на нього ведуть пункт меню «Валіза» й адреса без розділу чи з невідомим. */
export const TRIP_START_PATH = `${TRIP_PATH}/${TRIP_ROAD_SECTION}`;
