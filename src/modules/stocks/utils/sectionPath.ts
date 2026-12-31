import { STOCKS_PATH } from "../consts/paths.ts";

/** Адреса розділу «Запасів» за його id у каталозі (`module` позицій). */
export function stockSectionPath(sectionId: string): string {
  return `${STOCKS_PATH}/${sectionId}`;
}
