import { uk } from "../../../shared/i18n/uk.ts";
import { OTHER_CATEGORY_TONE } from "../consts/categoryTones.ts";
import {
  DEFAULT_CATEGORY_IDS,
  DEFAULT_CATEGORY_NAMES,
  DEFAULT_CATEGORY_TONES,
  OTHER_CATEGORY_ID,
} from "../consts/defaultCategories.ts";
import {
  DEFAULT_SECTION_ICONS,
  DEFAULT_SECTION_IDS,
  DEFAULT_SECTION_NAMES,
} from "../consts/defaultSections.ts";
import { CATALOG_PAGES } from "../consts/pages.ts";
import type { Category, Section } from "../entities/section.ts";
import type { DefaultCategoryId, DefaultSectionId } from "../types/catalog.ts";

/** Вбудовані розділи всіх сторінок без змін користувача. */
export const DEFAULT_SECTIONS: readonly Section[] = CATALOG_PAGES.flatMap((page): Section[] =>
  DEFAULT_SECTION_IDS[page].map((id, order): Section => ({
    id,
    page,
    name: DEFAULT_SECTION_NAMES[id],
    icon: DEFAULT_SECTION_ICONS[id],
    order,
    hidden: false,
  })),
);

/** Розділ є в коді: його документ — лише зміни (ADR-038). */
export function isBuiltInSection(sectionId: string): boolean {
  return DEFAULT_SECTIONS.some(({ id }): boolean => id === sectionId);
}

/** Категорія є в коді, зокрема «Інше» будь-якого розділу: її документ — лише зміни (ADR-038). */
export function isBuiltInCategory(sectionId: string, categoryId: string): boolean {
  return defaultCategories(sectionId).some(({ id }): boolean => id === categoryId);
}

function builtInCategories<S extends DefaultSectionId>(
  sectionId: S,
  ids: readonly DefaultCategoryId<S>[],
): readonly Category[] {
  return ids.map((id, order): Category => ({
    id,
    sectionId,
    name: DEFAULT_CATEGORY_NAMES[sectionId][id],
    tone: DEFAULT_CATEGORY_TONES[sectionId][id],
    order,
    hidden: false,
  }));
}

const DEFAULT_CATEGORIES: ReadonlyMap<string, readonly Category[]> = new Map(
  CATALOG_PAGES.flatMap((page): readonly DefaultSectionId[] => DEFAULT_SECTION_IDS[page]).map(
    (id): [string, readonly Category[]] => [id, builtInCategories(id, DEFAULT_CATEGORY_IDS[id])],
  ),
);

/** «Інше» розділу, у якого немає вбудованих категорій. */
export function otherCategory(sectionId: string): Category {
  return {
    id: OTHER_CATEGORY_ID,
    sectionId,
    name: uk.catalog.otherCategory,
    tone: OTHER_CATEGORY_TONE,
    order: 0,
    hidden: false,
  };
}

/** Категорії розділу без змін користувача: у власному розділі — лише «Інше». */
export function defaultCategories(sectionId: string): readonly Category[] {
  return DEFAULT_CATEGORIES.get(sectionId) ?? [otherCategory(sectionId)];
}
