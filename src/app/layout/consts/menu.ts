import { Luggage, Package, Shirt, SlidersHorizontal } from "lucide-react";
import { BELONGINGS_START_PATH } from "../../../modules/belongings/index.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import { SETTINGS_START_PATH, START_PATH, TRIP_PATH } from "../../paths.ts";
import { PAGE_IDS } from "../../registry/pages.ts";
import type { PageId } from "../../registry/types.ts";
import type { MenuItem } from "../types/menu.ts";

/**
 * Пункт меню на кожну сторінку: `Record` не компілюється без сторінки чи з зайвою, порядок — з
 * `PAGE_IDS`. «Запаси» відкривають стартовий екран — список покупок (ADR-018), «Речі» й
 * «Налаштування» — перший розділ (ADR-033, ADR-035).
 */
const MENU_ENTRIES: Record<PageId, Omit<MenuItem, "page">> = {
  stocks: { path: START_PATH, label: uk.menu.stocks, icon: Package },
  belongings: { path: BELONGINGS_START_PATH, label: uk.menu.belongings, icon: Shirt },
  trip: { path: TRIP_PATH, label: uk.menu.trip, icon: Luggage },
  settings: { path: SETTINGS_START_PATH, label: uk.menu.settings, icon: SlidersHorizontal },
};

/** Пункти бічного меню в порядку сторінок (ADR-030). */
export const MENU_ITEMS: readonly MenuItem[] = PAGE_IDS.map((page): MenuItem => ({
  page,
  ...MENU_ENTRIES[page],
}));
