import { Luggage, Package, Shirt, SlidersHorizontal } from "lucide-react";
import { BELONGINGS_PATH } from "../../../modules/belongings/index.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import { TRIP_START_PATH } from "../../../modules/trip/index.ts";
import { SETTINGS_START_PATH, START_PATH } from "../../paths.ts";
import { PAGE_IDS } from "../../registry/pages.ts";
import type { PageId } from "../../registry/types.ts";
import type { MenuItem } from "../types/menu.ts";

/**
 * Пункт меню на кожну сторінку: `Record` не компілюється без сторінки чи з зайвою, порядок — з
 * `PAGE_IDS`. «Запаси» відкривають стартовий екран — список покупок (ADR-018), «Валіза»
 * й «Налаштування» — перший розділ (ADR-035, ADR-036), «Речі» — адресу сторінки, з якої екран веде
 * на перший видимий розділ каталогу (ADR-039).
 */
const MENU_ENTRIES: Record<PageId, Omit<MenuItem, "page">> = {
  stocks: { path: START_PATH, label: uk.menu.stocks, icon: Package },
  belongings: { path: BELONGINGS_PATH, label: uk.menu.belongings, icon: Shirt },
  trip: { path: TRIP_START_PATH, label: uk.menu.trip, icon: Luggage },
  settings: { path: SETTINGS_START_PATH, label: uk.menu.settings, icon: SlidersHorizontal },
};

/** Пункти бічного меню в порядку сторінок (ADR-030). */
export const MENU_ITEMS: readonly MenuItem[] = PAGE_IDS.map((page): MenuItem => ({
  page,
  ...MENU_ENTRIES[page],
}));
