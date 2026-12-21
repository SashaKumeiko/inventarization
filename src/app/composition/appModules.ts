import {
  Apple,
  Backpack,
  Bath,
  FileText,
  HeartPulse,
  House,
  type LucideIcon,
  Route,
  Shirt,
  ShoppingCart,
  Smartphone,
  SprayCan,
  ToyBrick,
  UserRound,
} from "lucide-react";
import { PharmacyListScreen } from "../../modules/pharmacy/index.ts";
import { GroceriesListScreen } from "../../modules/groceries/index.ts";
import { PHARMACY_PATH, GROCERIES_PATH } from "../paths.ts";
import { LoginScreen } from "../../modules/auth/index.ts";
import {
  BELONGING_SECTION_PATHS,
  BELONGING_SECTIONS,
  BELONGINGS_ROUTE,
  type BelongingSection,
  BelongingsSectionScreen,
} from "../../modules/belongings/index.ts";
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
  TRIP_SECTION_LABELS,
  TRIP_SECTION_PATHS,
  TRIP_SECTIONS,
  type TripSection,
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
import type { ModuleId } from "../../shared/types/module.ts";
import type { AppStores } from "./appStores.ts";

/** Іконки розділів сторінки «Речі» на нижній панелі. */
const BELONGING_ICONS: Record<BelongingSection, LucideIcon> = {
  clothes: Shirt,
  hygiene: Bath,
  electronics: Smartphone,
  documents: FileText,
  toys: ToyBrick,
  otherBelongings: Backpack,
};

/** Іконки розділів сторінки «Запаси» на нижній панелі. */
const STOCK_ICONS: Record<ModuleId, LucideIcon> = {
  chemicals: SprayCan,
  pharmacy: HeartPulse,
  groceries: Apple,
};

/**
 * Іконки розділів «Валізи»: ті самі, що в «Запасах» і «Речах»; «В дорогу» — свій, закріплений
 * першим (Q-25).
 */
const TRIP_ICONS: Record<TripSection, LucideIcon> = {
  ...STOCK_ICONS,
  ...BELONGING_ICONS,
  road: Route,
};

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
          order: 10,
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
      nav: [
        {
          page: "stocks",
          path: PHARMACY_PATH,
          label: uk.nav.pharmacy,
          icon: STOCK_ICONS.pharmacy,
          order: 40,
        },
      ],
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
      nav: [
        {
          page: "stocks",
          path: GROCERIES_PATH,
          label: uk.nav.groceries,
          icon: STOCK_ICONS.groceries,
          order: 20,
        },
      ],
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
      nav: [
        {
          page: "stocks",
          path: CHEMICALS_PATH,
          label: uk.nav.chemicals,
          icon: STOCK_ICONS.chemicals,
          order: 30,
        },
      ],
      start: stores.chemicals.start,
      reset: stores.chemicals.reset,
    },
    // Речі: один екран на всі розділи, розділ — параметр адреси; панель — у порядку Q-25.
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
      nav: BELONGING_SECTIONS.map((section, order): NavEntry => ({
        page: "belongings",
        path: BELONGING_SECTION_PATHS[section],
        label: uk.belongings.sections[section],
        icon: BELONGING_ICONS[section],
        order,
      })),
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
        icon: TRIP_ICONS[section],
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
