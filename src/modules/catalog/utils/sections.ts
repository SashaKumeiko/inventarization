import { uk } from "../../../shared/i18n/uk.ts";
import type { CatalogSection } from "../entities/section.ts";
import type { SectionIconKey } from "../types/catalog.ts";
import type { ShownSection } from "../types/shownSection.ts";
import { DEFAULT_SECTIONS, otherCategory } from "./defaults.ts";

const UNKNOWN_SECTION_ICON: SectionIconKey = "package";

/** Розділи, які є на панелі: у порядку показу, без прихованих. */
export function visibleSections(sections: readonly CatalogSection[]): readonly CatalogSection[] {
  return sections.filter(({ hidden }): boolean => !hidden);
}

/** Єдиний видимий розділ сторінки: без нього її панель була б порожня (REQ-CAT-03). */
export function isLastVisible(sections: readonly CatalogSection[], sectionId: string): boolean {
  return visibleSections(sections).every(({ id }): boolean => id === sectionId);
}

/**
 * Розділ, яким показується позиція: зокрема прихований, а невідомий (видалений, ще не завантажений
 * або пошкоджений) — «Інше» з коробкою й однією категорією «Інше». У базі `module` лишається своїм.
 */
export function shownSection(sections: readonly CatalogSection[], sectionId: string): ShownSection {
  return (
    sections.find(({ id }): boolean => id === sectionId) ?? {
      id: sectionId,
      name: uk.catalog.unknownSection,
      icon: UNKNOWN_SECTION_ICON,
      categories: [otherCategory(sectionId)],
    }
  );
}

/** Місце розділу в `sections` для сортування; невідомий — після всіх. */
export function sectionPosition(sections: readonly CatalogSection[], sectionId: string): number {
  const position = sections.findIndex(({ id }): boolean => id === sectionId);
  return position === -1 ? sections.length : position;
}

/** Вбудований розділ, якого не перейменовано: його можна називати й текстами, написаними для нього. */
export function hasDefaultName({ id, name }: Pick<CatalogSection, "id" | "name">): boolean {
  return DEFAULT_SECTIONS.some((section): boolean => section.id === id && section.name === name);
}
