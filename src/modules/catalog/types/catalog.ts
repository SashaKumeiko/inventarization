import type { uk } from "../../../shared/i18n/uk.ts";
import type { CATEGORY_TONES } from "../consts/categoryTones.ts";
import type { DEFAULT_CATEGORY_IDS } from "../consts/defaultCategories.ts";
import type { DEFAULT_SECTION_IDS } from "../consts/defaultSections.ts";
import type { CATALOG_PAGES } from "../consts/pages.ts";

/** Сторінка, до якої належить розділ. */
export type CatalogPage = (typeof CATALOG_PAGES)[number];

export type CategoryTone = (typeof CATEGORY_TONES)[number];

/** Розділ, який є в коді (вбудований). */
export type DefaultSectionId = (typeof DEFAULT_SECTION_IDS)[CatalogPage][number];

/** Вбудована категорія розділу `S`. */
export type DefaultCategoryId<S extends DefaultSectionId> =
  (typeof DEFAULT_CATEGORY_IDS)[S][number];

/** Ключ іконки з набору; у базі може бути й невідомий. */
export type SectionIconKey = keyof typeof uk.catalog.icons;
