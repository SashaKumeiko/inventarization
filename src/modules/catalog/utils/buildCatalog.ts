import { OTHER_CATEGORY_ID } from "../consts/defaultCategories.ts";
import type { CatalogSection, Category, Section } from "../entities/section.ts";
import type { CatalogState } from "../types/catalogState.ts";
import type { CatalogPage } from "../types/catalog.ts";
import { DEFAULT_SECTIONS, defaultCategories } from "./defaults.ts";

/**
 * Накладає розділи й категорії з бази на типові (ADR-038). Категорії розділу, якого немає
 * (видалений чи пошкоджений), пропускає.
 */
export function buildCatalog(
  storedSections: readonly Section[],
  storedCategories: readonly Category[],
): CatalogState["sections"] {
  const sections = overlay(DEFAULT_SECTIONS, storedSections);
  const onPage = (page: CatalogPage): readonly CatalogSection[] =>
    sections
      .filter((section): boolean => section.page === page)
      .toSorted(byOrder)
      .map((section): CatalogSection => ({
        ...section,
        categories: overlay(
          defaultCategories(section.id),
          storedCategories.filter(({ sectionId }): boolean => sectionId === section.id),
        ).toSorted(byOrder),
      }));
  return { stocks: onPage("stocks"), belongings: onPage("belongings") };
}

/** Типові елементи, замінені збереженими з тим самим id, і решта збережених. */
function overlay<T extends { id: string }>(defaults: readonly T[], stored: readonly T[]): T[] {
  return [
    ...new Map([...defaults, ...stored].map((item): [string, T] => [item.id, item])).values(),
  ];
}

/** За однакового порядку «Інше» — останнє, решта — за id, щоб порядок на обох телефонах збігався. */
function byOrder(a: Section | Category, b: Section | Category): number {
  return (
    a.order - b.order ||
    Number(a.id === OTHER_CATEGORY_ID) - Number(b.id === OTHER_CATEGORY_ID) ||
    (a.id < b.id ? -1 : 1)
  );
}
