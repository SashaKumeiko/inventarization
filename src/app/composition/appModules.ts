import { HeartPulse, Apple } from "lucide-react";
import { PharmacyListScreen } from "../../modules/pharmacy/index.ts";
import { GroceriesListScreen } from "../../modules/groceries/index.ts";
import { PHARMACY_PATH, GROCERIES_PATH } from "../paths.ts";
import { ShoppingCart, SprayCan } from "lucide-react";
import { LoginScreen } from "../../modules/auth/index.ts";
import { ChemicalsListScreen } from "../../modules/chemicals/index.ts";
import {
  InviteSection,
  JOIN_PATH,
  JoinScreen,
  ONBOARDING_PATH,
  OnboardingScreen,
} from "../../modules/household/index.ts";
import { ShoppingListScreen } from "../../modules/shopping/index.ts";
import { TripScreen } from "../../modules/trip/index.ts";
import { uk } from "../../shared/i18n/uk.ts";
import { CHEMICALS_PATH, LOGIN_PATH, SHOPPING_PATH, TRIP_PATH } from "../paths.ts";
import type { AppModule } from "../registry/types.ts";
import type { AppStores } from "./appStores.ts";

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
      ],
      settingsSection: InviteSection,
      reset: stores.household.reset,
    },
    {
      id: "shopping",
      routes: [
        { path: SHOPPING_PATH, access: "member", page: "stocks", Component: ShoppingListScreen },
      ],
      nav: { path: SHOPPING_PATH, label: uk.nav.shopping, icon: ShoppingCart, order: 10 },
      start: stores.shopping.start,
      reset: stores.shopping.reset,
    },
    {
      id: "pharmacy",
      routes: [
        { path: PHARMACY_PATH, access: "member", page: "stocks", Component: PharmacyListScreen },
      ],
      nav: { path: PHARMACY_PATH, label: uk.nav.pharmacy, icon: HeartPulse, order: 40 },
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
      nav: { path: GROCERIES_PATH, label: uk.nav.groceries, icon: Apple, order: 20 },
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
      nav: { path: CHEMICALS_PATH, label: uk.nav.chemicals, icon: SprayCan, order: 30 },
      start: stores.chemicals.start,
      reset: stores.chemicals.reset,
    },
    // Речі: поки лише дані; сторінка й розділи — BEL-02.
    {
      id: "belongings",
      routes: [],
      start: stores.belongings.start,
      reset: stores.belongings.reset,
    },
    {
      id: "trip",
      routes: [{ path: TRIP_PATH, access: "member", page: "trip", Component: TripScreen }],
    },
  ];
}
