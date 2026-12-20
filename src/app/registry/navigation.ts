import type { NavEntry } from "./types.ts";

/**
 * Розділи нижньої навігації: закріплений — першим, решта — за зростанням `order` (за однакового
 * `order` — у порядку переліку). Що закріплений розділ лише один, перевіряє тест реєстру
 * (ADR-018, ADR-031).
 */
export function buildNavItems(entries: readonly NavEntry[]): NavEntry[] {
  return entries.toSorted(
    (a, b): number => Number(b.pinned === true) - Number(a.pinned === true) || a.order - b.order,
  );
}
