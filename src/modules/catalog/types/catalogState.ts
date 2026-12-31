import type { CatalogItem } from "../entities/catalogItem.ts";
import type { CatalogSection } from "../entities/section.ts";
import type { CatalogPage } from "./catalog.ts";

/** Розділи кожної сторінки з категоріями в порядку показу, зокрема приховані (`hidden`). */
export type CatalogSections = Record<CatalogPage, readonly CatalogSection[]>;

export interface CatalogState {
  /** Готові завжди: чого база не змінила або чого ще не завантажено, те типове. */
  sections: CatalogSections;
  /** Позиції всіх розділів, щоб їх порахувати; `null` — ще не відомі або їх підписка впала. */
  items: readonly CatalogItem[] | null;
  /**
   * Підписка на розділи чи категорії ще не відповіла й не впала остаточно: невідомий розділ може
   * виявитися власним.
   */
  loading: boolean;
  /**
   * Підписка на розділи чи категорії впала (на позиції — ні: тоді лише `items` — `null`); у
   * `sections` — останні отримані зміни, а без них — типові значення.
   */
  loadFailed: boolean;
  /** Сервер відхилив останній запис; дані з бази підписка вже повернула. */
  writeFailed: boolean;
}
