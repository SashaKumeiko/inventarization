import type { CatalogItem } from "../entities/catalogItem.ts";
import type { CatalogSection } from "../entities/section.ts";
import type { CatalogPage } from "./catalog.ts";

/** Розділи кожної сторінки з категоріями в порядку показу, зокрема приховані (`hidden`). */
export type CatalogSections = Record<CatalogPage, readonly CatalogSection[]>;

export interface CatalogState {
  /** Готові завжди: чого база не змінила або чого ще не завантажено, те типове. */
  sections: CatalogSections;
  /** Розділи вже підтвердив сервер: невідомий розділ позиції справді видалено. */
  sectionsConfirmed: boolean;
  /** Id усіх документів розділів, зокрема пошкоджених: розділ такого є, хоч його й не показано. */
  sectionDocumentIds: readonly string[];
  /**
   * Позиції всіх розділів: їх рахують, переводять в «Інше» разом із видаленням категорії й
   * показують, коли розділу вже немає. `null` — ще не відомі або їх підписка впала.
   */
  items: readonly CatalogItem[] | null;
  /**
   * Останній знімок позицій — від сервера; без зв'язку знову `false`. Лише тоді відсутність позицій
   * у розділі означає, що він порожній.
   */
  itemsConfirmed: boolean;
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
