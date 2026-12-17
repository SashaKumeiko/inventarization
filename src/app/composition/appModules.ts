import { LoginScreen } from "../../modules/auth/index.ts";
import {
  InviteSection,
  JOIN_PATH,
  JoinScreen,
  ONBOARDING_PATH,
  OnboardingScreen,
} from "../../modules/household/index.ts";
import { LOGIN_PATH } from "../paths.ts";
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
  ];
}
