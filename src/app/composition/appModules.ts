import { House, ListTree, Route, ShoppingCart, UserRound } from "lucide-react";
import { LoginScreen } from "../../modules/auth/index.ts";
import {
  BELONGINGS_ROUTE,
  belongingSectionPath,
  BelongingsSectionScreen,
} from "../../modules/belongings/index.ts";
import { type CatalogSection, SectionsScreen, sectionIcon } from "../../modules/catalog/index.ts";
import {
  HouseholdSettingsScreen,
  JOIN_PATH,
  JoinScreen,
  ONBOARDING_PATH,
  OnboardingScreen,
} from "../../modules/household/index.ts";
import { ShoppingListScreen } from "../../modules/shopping/index.ts";
import { STOCKS_ROUTE, stockSectionPath, StocksSectionScreen } from "../../modules/stocks/index.ts";
import {
  TRIP_ROUTE,
  TRIP_START_PATH,
  TripScreen,
  tripSectionPath,
  tripSections,
} from "../../modules/trip/index.ts";
import { uk } from "../../shared/i18n/uk.ts";
import {
  LOGIN_PATH,
  SETTINGS_ACCOUNT_PATH,
  SETTINGS_HOUSEHOLD_PATH,
  SETTINGS_SECTIONS_PATH,
  SHOPPING_PATH,
} from "../paths.ts";
import { AccountScreen } from "../settings/index.ts";
import type { AppModule, NavEntry, PageId } from "../registry/types.ts";
import type { AppStores } from "./appStores.ts";

/**
 * Видимі розділи каталогу на нижній панелі сторінки `page`: назва, іконка й порядок — з каталогу
 * (ADR-039). `pathOf` дає адресу розділу за його id.
 */
function catalogNav(
  page: PageId,
  sections: readonly CatalogSection[],
  pathOf: (id: string) => string,
): readonly NavEntry[] {
  return sections.flatMap(({ id, name, icon, hidden }, order): NavEntry[] =>
    hidden ? [] : [{ page, path: pathOf(id), label: name, icon: sectionIcon(icon), order }],
  );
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
    // Розділи й категорії (ADR-038): перед модулями, які їх читають.
    {
      id: "catalog",
      routes: [
        {
          // Параметр — сторінка, чиї розділи показано: «Запаси» чи «Речі».
          path: `${SETTINGS_SECTIONS_PATH}/:page?`,
          access: "member",
          page: "settings",
          Component: SectionsScreen,
        },
      ],
      nav: [
        {
          page: "settings",
          path: SETTINGS_SECTIONS_PATH,
          label: uk.catalog.navLabel,
          icon: ListTree,
          order: 0,
        },
      ],
      start: stores.catalog.start,
      reset: stores.catalog.reset,
    },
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
    // Запаси й речі: один екран на всі розділи сторінки, розділ — параметр адреси.
    {
      id: "stocks",
      routes: [
        { path: STOCKS_ROUTE, access: "member", page: "stocks", Component: StocksSectionScreen },
      ],
      nav: ({ stocks }): readonly NavEntry[] => catalogNav("stocks", stocks, stockSectionPath),
      start: stores.stocks.start,
      reset: stores.stocks.reset,
    },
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
      nav: ({ belongings }): readonly NavEntry[] =>
        catalogNav("belongings", belongings, belongingSectionPath),
      start: stores.belongings.start,
      reset: stores.belongings.reset,
    },
    {
      id: "trip",
      routes: [{ path: TRIP_ROUTE, access: "member", page: "trip", Component: TripScreen }],
      // «В дорогу» закріплений першим, далі «Речі», потім «Запаси» (REQ-TRIP-03).
      nav: (catalog): readonly NavEntry[] => [
        {
          page: "trip",
          path: TRIP_START_PATH,
          label: uk.trip.sections.road,
          icon: Route,
          order: -1,
          pinned: true,
        },
        ...catalogNav("trip", tripSections(catalog), tripSectionPath),
      ],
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
