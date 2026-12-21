import { uk } from "../../../shared/i18n/uk.ts";
import type { TripSection } from "../types/sections.ts";

/** Розділ «В дорогу»: позиції вибраного списку (TRIP-04); закріплений першим на панелі (Q-25). */
export const TRIP_ROAD_SECTION = "road";

/**
 * Розділи з позиціями запасів і речей у порядку нижньої панелі «Валізи» (Q-25). Значення — `module`
 * позицій у `items` (`MODULE_IDS` і розділи «Речей», ADR-032): розділ показує позиції з таким
 * `module`. Що переліки збігаються, перевіряє `appModules.test.ts` — модуль не імпортує інших
 * модулів заради id (ADR-032).
 */
export const TRIP_ITEM_SECTIONS = [
  "clothes",
  "hygiene",
  "pharmacy",
  "electronics",
  "documents",
  "toys",
  "otherBelongings",
  "chemicals",
  "groceries",
] as const;

/** Усі розділи «Валізи»: «В дорогу» першим. */
export const TRIP_SECTIONS = [TRIP_ROAD_SECTION, ...TRIP_ITEM_SECTIONS] as const;

/** Підписи розділів — ті самі, що на панелях «Запасів» і «Речей». */
export const TRIP_SECTION_LABELS: Record<TripSection, string> = {
  road: uk.trip.sections.road,
  clothes: uk.belongings.sections.clothes,
  hygiene: uk.belongings.sections.hygiene,
  pharmacy: uk.nav.pharmacy,
  electronics: uk.belongings.sections.electronics,
  documents: uk.belongings.sections.documents,
  toys: uk.belongings.sections.toys,
  otherBelongings: uk.belongings.sections.otherBelongings,
  chemicals: uk.nav.chemicals,
  groceries: uk.nav.groceries,
};
