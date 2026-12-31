import type { CatalogPage, CategoryTone } from "../types/catalog.ts";

/** Розділ «Запасів» чи «Речей»: типовий, змінений користувачем або власний (ADR-038). */
export interface Section {
  /** Значення `module` позицій. */
  id: string;
  page: CatalogPage;
  name: string;
  /** Ключ іконки, зокрема невідомий цій версії; іконку дає `sectionIcon`. */
  icon: string;
  order: number;
  hidden: boolean;
}

/** Категорія розділу. */
export interface Category {
  /** Значення `category` позицій; унікальне лише в межах розділу. */
  id: string;
  sectionId: string;
  name: string;
  tone: CategoryTone;
  order: number;
  hidden: boolean;
}

/** Розділ із категоріями в порядку показу, зокрема прихованими. */
export interface CatalogSection extends Section {
  categories: readonly Category[];
}
