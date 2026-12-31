export { OTHER_CATEGORY_ID } from "./consts/defaultCategories.ts";
export { DEFAULT_SECTION_IDS } from "./consts/defaultSections.ts";
// Лише для тестів viewmodels інших модулів: типовий каталог без store.
export { INITIAL_CATALOG_STATE } from "./consts/initialCatalogState.ts";
export type { CatalogSection } from "./entities/section.ts";
export type { CatalogStore } from "./stores/CatalogStore.ts";
export type { CatalogPage } from "./types/catalog.ts";
export type { CatalogSections, CatalogState } from "./types/catalogState.ts";
export type { PickedSection } from "./types/pickedSection.ts";
export { shownCategory, visibleCategories } from "./utils/categories.ts";
export { pickSection } from "./utils/pickSection.ts";
export { sectionIcon } from "./utils/sectionIcon.ts";
