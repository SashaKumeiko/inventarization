import type { CatalogSection, CatalogSections } from "../../catalog/index.ts";

/**
 * Розділи «Валізи» з позиціями: спершу «Речі», потім «Запаси», у порядку каталогу (REQ-TRIP-03),
 * зокрема приховані: на панелі їх немає, але їхні позиції є в «В дорогу».
 */
export function tripSections({ belongings, stocks }: CatalogSections): readonly CatalogSection[] {
  return [...belongings, ...stocks];
}
