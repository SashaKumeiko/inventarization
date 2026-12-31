import type { CatalogSections } from "../../modules/catalog/index.ts";
import type { AppModule, PageId, NavEntry, SectionGroups } from "./types.ts";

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

/**
 * Розділи кожної сторінки в порядку панелі (`buildNavItems`) за поточним каталогом (ADR-039). У
 * переліку лише сторінки, що мають розділи: саме на них є нижня панель (ADR-033).
 */
export function pageSections(
  modules: readonly AppModule[],
  catalog: CatalogSections,
): ReadonlyMap<PageId, NavEntry[]> {
  const entries = modules.flatMap(({ nav = [] }): readonly NavEntry[] =>
    typeof nav === "function" ? nav(catalog) : nav,
  );
  const pages = new Set(entries.map((entry): PageId => entry.page));
  return new Map(
    [...pages].map((page): [PageId, NavEntry[]] => [
      page,
      buildNavItems(entries.filter((entry): boolean => entry.page === page)),
    ]),
  );
}

/** Найбільше розділів на нижній панелі одночасно, разом із закріпленим (REQ-UX-12). */
const NAV_SLOTS = 4;

/** Закріплений розділ і групи решти: по `NAV_SLOTS` разом із закріпленим (REQ-UX-12). */
export function groupSections(sections: readonly NavEntry[]): SectionGroups {
  const [first, ...rest] = sections;
  const pinned = first?.pinned === true ? first : null;
  const paged = pinned ? rest : sections;
  const size = pinned ? NAV_SLOTS - 1 : NAV_SLOTS;
  return {
    pinned,
    groups: Array.from({ length: Math.ceil(paged.length / size) }, (_, index): NavEntry[] =>
      paged.slice(index * size, (index + 1) * size),
    ),
  };
}
