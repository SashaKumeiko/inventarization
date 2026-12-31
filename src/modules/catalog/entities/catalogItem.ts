import type { CatalogPage } from "../types/catalog.ts";

/** Позиція так, як її бачить каталог: щоб порахувати й показати ту, що лишилася без розділу. */
export interface CatalogItem {
  id: string;
  name: string;
  /** Сторінка за формою позиції: запас має статус, річ — ні (ADR-032). */
  page: CatalogPage;
  /** Значення `module`. */
  sectionId: string;
  /** Значення `category`. */
  categoryId: string;
}
