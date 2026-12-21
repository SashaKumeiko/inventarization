import type { BelongingSection } from "../types/sections.ts";
import { BELONGING_SECTIONS } from "./sections.ts";

/** Адреса сторінки «Речі»: адреси розділів — `${BELONGINGS_PATH}/<розділ>`. */
export const BELONGINGS_PATH = "/belongings";

/**
 * Маршрут екрана розділу: розділ — параметр адреси. Без розділу чи з невідомим екран веде на
 * перший розділ.
 */
export const BELONGINGS_ROUTE = `${BELONGINGS_PATH}/:section?`;

/**
 * Адреси розділів — пунктів нижньої панелі сторінки «Речі»: будуються з `BELONGING_SECTIONS`,
 * тож адреса не розійдеться з розділом.
 */
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Ключі — рівно BELONGING_SECTIONS, а Object.fromEntries типізує їх лише як string.
export const BELONGING_SECTION_PATHS = Object.fromEntries(
  BELONGING_SECTIONS.map((section): [BelongingSection, string] => [
    section,
    `${BELONGINGS_PATH}/${section}`,
  ]),
) as Record<BelongingSection, string>;

/** Перший розділ: на нього ведуть пункт меню «Речі» й адреса без розділу чи з невідомим. */
export const BELONGINGS_START_PATH = BELONGING_SECTION_PATHS[BELONGING_SECTIONS[0]];
