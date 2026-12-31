import type { CatalogSection } from "../entities/section.ts";
import type { CatalogPage } from "./catalog.ts";

/** Розділи кожної сторінки з категоріями в порядку показу, зокрема приховані (`hidden`). */
export type CatalogSections = Record<CatalogPage, readonly CatalogSection[]>;

export interface CatalogState {
  /** Готові завжди: чого база не змінила або чого ще не завантажено, те типове. */
  sections: CatalogSections;
  /**
   * Хоча б одна підписка ще не відповіла й не впала остаточно: невідомий розділ може виявитися
   * власним.
   */
  loading: boolean;
  /** Підписка впала; у `sections` — останні отримані зміни, а без них — типові значення. */
  loadFailed: boolean;
}
