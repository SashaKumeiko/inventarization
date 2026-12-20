import type { NavEntry } from "../../registry/types.ts";

/** Розділ нижньої панелі з лічильником на іконці (лише «Покупки»). */
export type NavItem = NavEntry & { count: number | null; ariaLabel: string };

/** Група розділів, яку панель показує одночасно, і чи є групи ліворуч і праворуч. */
export interface NavGroup {
  items: readonly NavItem[];
  hasPrevious: boolean;
  hasNext: boolean;
}
