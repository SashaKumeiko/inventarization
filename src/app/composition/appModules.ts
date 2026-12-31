import { House, ShoppingCart, UserRound } from "lucide-react";
import { PharmacyListScreen } from "../../modules/pharmacy/index.ts";
import { GroceriesListScreen } from "../../modules/groceries/index.ts";
import { PHARMACY_PATH, GROCERIES_PATH } from "../paths.ts";
import { LoginScreen } from "../../modules/auth/index.ts";
import {
  BELONGINGS_ROUTE,
  belongingSectionPath,
  BelongingsSectionScreen,
} from "../../modules/belongings/index.ts";
import { type CatalogSection, sectionIcon } from "../../modules/catalog/index.ts";
import { ChemicalsListScreen } from "../../modules/chemicals/index.ts";
import {
  HouseholdSettingsScreen,
  JOIN_PATH,
  JoinScreen,
  ONBOARDING_PATH,
  OnboardingScreen,
} from "../../modules/household/index.ts";
import { ShoppingListScreen } from "../../modules/shopping/index.ts";
import {
  TRIP_ROAD_SECTION,
  TRIP_ROUTE,
  TRIP_SECTION_ICONS,
  TRIP_SECTION_LABELS,
  TRIP_SECTION_PATHS,
  TRIP_SECTIONS,
  TripScreen,
} from "../../modules/trip/index.ts";
import { uk } from "../../shared/i18n/uk.ts";
import {
  CHEMICALS_PATH,
  LOGIN_PATH,
  SETTINGS_ACCOUNT_PATH,
  SETTINGS_HOUSEHOLD_PATH,
  SHOPPING_PATH,
} from "../paths.ts";
import { AccountScreen } from "../settings/index.ts";
import type { AppModule, NavEntry } from "../registry/types.ts";
import type { AppStores } from "./appStores.ts";

/**
 * Видимі розділи каталогу на нижній панелі їхньої сторінки: назва, іконка й порядок — з каталогу
 * (ADR-039). `pathOf` дає адресу розділу або `null`, якщо екрана для нього в модулі немає.
 */
function catalogNav(
  sections: readonly CatalogSection[],
  pathOf: (id: string) => string | null,
): readonly NavEntry[] {
  return sections.flatMap(({ id, page, name, icon, hidden }, order): NavEntry[] => {
    const path = hidden ? null : pathOf(id);
    return path === null ? [] : [{ page, path, label: name, icon: sectionIcon(icon), order }];
  });
}

/**
 * Реєстр модулів застосунку (ADR-015, ADR-018). Маршрути беруться з `index.ts`; `start` і
 * `reset` викликають store з `stores`. Корінь композиції запускає модулі, коли відоме
 * `householdId`, а вихід скидає їх у зворотному порядку.
 */
export function createAppModules(stores: AppStores): readonly AppModule[] {
  return [
    {
      id: "auth",
      routes: [{ path: LOGIN_PATH, access: "public", Component: LoginScreen }],
    },
    {
      id: "household",
      routes: [
        { path: ONBOARDING_PATH, access: "signedIn", Component: OnboardingScreen },
        { path: JOIN_PATH, access: "signedIn", Component: JoinScreen },
        {
          path: SETTINGS_HOUSEHOLD_PATH,
          access: "member",
          page: "settings",
          Component: HouseholdSettingsScreen,
        },
      ],
      nav: [
        {
          page: "settings",
          path: SETTINGS_HOUSEHOLD_PATH,
          label: uk.household.settingsTitle,
          icon: House,
          order: 10,
        },
      ],
      reset: stores.household.reset,
    },
    // Розділи й категорії (ADR-038): екранів ще немає; перед модулями, які їх читають.
    { id: "catalog", routes: [], start: stores.catalog.start, reset: stores.catalog.reset },
    {
      id: "shopping",
      routes: [
        { path: SHOPPING_PATH, access: "member", page: "stocks", Component: ShoppingListScreen },
      ],
      nav: [
        {
          page: "stocks",
          path: SHOPPING_PATH,
          label: uk.nav.shopping,
          icon: ShoppingCart,
          // Перед розділами каталогу: їхній `order` — місце в переліку, від 0.
          order: -1,
        },
      ],
      start: stores.shopping.start,
      reset: stores.shopping.reset,
    },
    {
      id: "pharmacy",
      routes: [
        { path: PHARMACY_PATH, access: "member", page: "stocks", Component: PharmacyListScreen },
      ],
      nav: ({ stocks }): readonly NavEntry[] =>
        catalogNav(stocks, (id): string | null => (id === "pharmacy" ? PHARMACY_PATH : null)),
      start: stores.pharmacy.start,
      reset: stores.pharmacy.reset,
    },
    {
      id: "groceries",
      routes: [
        {
          path: GROCERIES_PATH,
          access: "member",
          page: "stocks",
          Component: GroceriesListScreen,
        },
      ],
      nav: ({ stocks }): readonly NavEntry[] =>
        catalogNav(stocks, (id): string | null => (id === "groceries" ? GROCERIES_PATH : null)),
      start: stores.groceries.start,
      reset: stores.groceries.reset,
    },
    {
      id: "chemicals",
      routes: [
        {
          path: CHEMICALS_PATH,
          access: "member",
          page: "stocks",
          Component: ChemicalsListScreen,
        },
      ],
      nav: ({ stocks }): readonly NavEntry[] =>
        catalogNav(stocks, (id): string | null => (id === "chemicals" ? CHEMICALS_PATH : null)),
      start: stores.chemicals.start,
      reset: stores.chemicals.reset,
    },
    // Речі: один екран на всі розділи, розділ — параметр адреси.
    {
      id: "belongings",
      routes: [
        {
          path: BELONGINGS_ROUTE,
          access: "member",
          page: "belongings",
          Component: BelongingsSectionScreen,
        },
      ],
      nav: ({ belongings }): readonly NavEntry[] => catalogNav(belongings, belongingSectionPath),
      start: stores.belongings.start,
      reset: stores.belongings.reset,
    },
    {
      id: "trip",
      routes: [{ path: TRIP_ROUTE, access: "member", page: "trip", Component: TripScreen }],
      // «В дорогу» закріплений першим, решта — у порядку Q-25 групами по три (ADR-031).
      nav: TRIP_SECTIONS.map((section, order): NavEntry => ({
        page: "trip",
        path: TRIP_SECTION_PATHS[section],
        label: TRIP_SECTION_LABELS[section],
        icon: TRIP_SECTION_ICONS[section],
        order,
        ...(section === TRIP_ROAD_SECTION && { pinned: true }),
      })),
      start: stores.trip.start,
      reset: stores.trip.reset,
    },
    // Розділ «Акаунт» — оболонки (`app/settings`): розділи всіх сторінок з одного реєстру (ADR-035); без `start`/`reset`.
    {
      id: "settings",
      routes: [
        {
          path: SETTINGS_ACCOUNT_PATH,
          access: "member",
          page: "settings",
          Component: AccountScreen,
        },
      ],
      nav: [
        {
          page: "settings",
          path: SETTINGS_ACCOUNT_PATH,
          label: uk.settings.account,
          icon: UserRound,
          order: 20,
        },
      ],
    },
  ];
}
