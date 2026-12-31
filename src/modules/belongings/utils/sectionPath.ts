import { BELONGINGS_PATH } from "../consts/paths.ts";

/** Адреса розділу «Речей» за його id у каталозі (`module` речей). */
export function belongingSectionPath(sectionId: string): string {
  return `${BELONGINGS_PATH}/${sectionId}`;
}
