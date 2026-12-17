import { AuthApi, AuthMapper, AuthStore } from "../../modules/auth/composition.ts";
import {
  HouseholdApi,
  HouseholdCreationService,
  HouseholdMapper,
  HouseholdStore,
} from "../../modules/household/composition.ts";
import type { FirebaseServices } from "../../shared/firebase/firebase.ts";
import { ServiceWorkerApi, UpdateStore } from "../pwa/composition.ts";

/** Stores застосунку, по одному екземпляру на весь час роботи. */
export interface AppStores {
  auth: AuthStore;
  household: HouseholdStore;
  update: UpdateStore;
}

/**
 * Api → маппер → store (ADR-027, ADR-028): єдине місце, де класи шарів отримують реалізації
 * своїх залежностей.
 */
export function createAppStores(firebase: FirebaseServices): AppStores {
  const householdApi = new HouseholdApi(firebase.db);
  return {
    auth: new AuthStore(new AuthApi(firebase.auth), new AuthMapper()),
    household: new HouseholdStore(
      householdApi,
      new HouseholdMapper(),
      new HouseholdCreationService(householdApi),
    ),
    update: new UpdateStore(new ServiceWorkerApi()),
  };
}
