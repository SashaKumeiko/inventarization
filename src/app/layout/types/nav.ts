import type { NavEntry } from "../../registry/types.ts";

/** Розділ нижньої панелі з лічильником на іконці (лише «Покупки»). */
export type NavItem = NavEntry & { count: number | null; ariaLabel: string };

/** Група розділів, яку панель показує одночасно, і чи є групи ліворуч і праворуч. */
export interface NavGroup {
  items: readonly NavItem[];
  hasPrevious: boolean;
  hasNext: boolean;
}

/** Нижня панель однієї сторінки (ADR-031, ADR-033). */
export interface PageNav {
  ariaLabel: string;
  previousLabel: string;
  nextLabel: string;
  /** Закріплений розділ: стоїть першим і не гортається (ADR-031). */
  pinned: NavItem | null;
  /** Групи решти розділів, які гортають стрілки й свайп; на «Запасах» — одна. */
  groups: readonly NavGroup[];
  /**
   * Груп більше однієї: панель має поля під стрілки по обидва боки, поки відкрита сторінка.
   * Інакше полів і стрілок немає, пункти на всю ширину (ADR-031).
   */
  paged: boolean;
}
