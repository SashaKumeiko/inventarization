import { OTHER_CATEGORY_ID } from "../consts/defaultCategories.ts";
import type { CatalogSection, Category, Section } from "../entities/section.ts";
import type { CatalogSections } from "../types/catalogState.ts";
import type { CatalogPage } from "../types/catalog.ts";
import { DEFAULT_SECTIONS, defaultCategories } from "./defaults.ts";

/**
 * Накладає розділи й категорії з бази на типові (ADR-038). Категорії розділу, якого немає
 * (видалений чи пошкоджений), пропускає.
 */
export function buildCatalog(
  storedSections: readonly Section[],
  storedCategories: readonly Category[],
): CatalogSections {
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

/**
 * «Інше» — останнє, хоч який у нього порядок; решта — за порядком, а за однакового — за id, щоб він
 * збігався на обох телефонах.
 */
function byOrder(a: Section | Category, b: Section | Category): number {
  return (
    Number(a.id === OTHER_CATEGORY_ID) - Number(b.id === OTHER_CATEGORY_ID) ||
    a.order - b.order ||
    (a.id < b.id ? -1 : 1)
  );
}
