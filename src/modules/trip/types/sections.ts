import type { TRIP_ITEM_SECTIONS, TRIP_SECTIONS } from "../consts/sections.ts";

/** Розділ «Валізи» з позиціями запасів чи речей — значення `module` цих позицій. */
export type TripItemSection = (typeof TRIP_ITEM_SECTIONS)[number];

/** Будь-який розділ «Валізи», зокрема «В дорогу». */
export type TripSection = (typeof TRIP_SECTIONS)[number];
