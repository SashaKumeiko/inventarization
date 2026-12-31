import { TRIP_PATH } from "../consts/paths.ts";

/** Адреса розділу «Валізи» за його id у каталозі (`module` позицій). */
export function tripSectionPath(sectionId: string): string {
  return `${TRIP_PATH}/${sectionId}`;
}
