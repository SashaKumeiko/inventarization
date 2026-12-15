import type { AppModule, NavItem } from "./types.ts";

/** Більше пунктів не вміщається на вузькому екрані із зонами дотику 44×44 px. */
export const MAX_NAV_ITEMS = 5;

/**
 * Пункти нижньої навігації з реєстру модулів: лише модулі з `nav`, за зростанням `order`
 * (за однакового `order` — у порядку реєстрації). Помилка конфігурації реєстру
 * (забагато пунктів, повтор шляху) кидає виняток, щоб тест реєстру її зловив.
 */
export function buildNavItems(modules: readonly AppModule[]): NavItem[] {
  const items = modules
    .flatMap((module) => (module.nav ? [{ moduleId: module.id, nav: module.nav }] : []))
    .toSorted((a, b) => a.nav.order - b.nav.order)
    .map(({ moduleId, nav }): NavItem => ({
      moduleId,
      path: nav.path,
      label: nav.label,
      icon: nav.icon,
      end: nav.path === "/",
    }));

  if (items.length > MAX_NAV_ITEMS) {
    throw new Error(
      `Bottom navigation supports at most ${MAX_NAV_ITEMS} items, got ${items.length}`,
    );
  }

  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.path)) {
      throw new Error(`Duplicate bottom navigation path: ${item.path}`);
    }
    seen.add(item.path);
  }

  return items;
}
