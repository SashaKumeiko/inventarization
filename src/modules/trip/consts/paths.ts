import type { TripSection } from "../types/sections.ts";
import { TRIP_ROAD_SECTION, TRIP_SECTIONS } from "./sections.ts";

/** Адреса сторінки «Валіза»: адреси розділів — `${TRIP_PATH}/<розділ>`. */
export const TRIP_PATH = "/trip";

/**
 * Маршрут сторінки: розділ — параметр адреси (як у «Речах», ADR-033). Без розділу чи з невідомим
 * екран веде на «В дорогу».
 */
export const TRIP_ROUTE = `${TRIP_PATH}/:section?`;

/** Адреси розділів — пунктів нижньої панелі «Валізи»: будуються з `TRIP_SECTIONS`. */
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Ключі — рівно TRIP_SECTIONS, а Object.fromEntries типізує їх лише як string.
export const TRIP_SECTION_PATHS = Object.fromEntries(
  TRIP_SECTIONS.map((section): [TripSection, string] => [section, `${TRIP_PATH}/${section}`]),
) as Record<TripSection, string>;

/** «В дорогу»: на нього ведуть пункт меню «Валіза» й адреса без розділу чи з невідомим. */
export const TRIP_START_PATH = TRIP_SECTION_PATHS[TRIP_ROAD_SECTION];
