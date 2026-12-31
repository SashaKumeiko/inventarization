import { DEFAULT_SECTION_IDS } from "../../catalog/index.ts";

/**
 * Розділи сторінки «Речі» — значення `module` речей у `items` (REQ-DATA-09, ADR-032), у порядку
 * нижньої панелі (Q-25). Окремо від `MODULE_IDS`: ті — модулі запасів зі статусом і кількістю.
 * Перелік — у каталозі (ADR-038); константа зникне, коли «Речі» братимуть розділи з
 * `CatalogStore` (CAT-03).
 */
export const BELONGING_SECTIONS = DEFAULT_SECTION_IDS.belongings;
