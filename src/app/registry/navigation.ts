import type { NavEntry } from "./types.ts";

/** Пункти нижньої навігації за зростанням `order` (за однакового `order` — у порядку переліку). */
export function buildNavItems(entries: readonly NavEntry[]): NavEntry[] {
  return entries.toSorted((a, b): number => a.order - b.order);
}
