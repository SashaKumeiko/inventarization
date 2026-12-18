import { AuthApi, AuthMapper, AuthStore } from "../../modules/auth/composition.ts";
import {
  ChemicalMapper,
  ChemicalsApi,
  ChemicalsStore,
  ListSettingsStore,
} from "../../modules/chemicals/composition.ts";
import {
  HouseholdApi,
  HouseholdCreationService,
  HouseholdJoiningService,
  HouseholdMapper,
  HouseholdStore,
  InviteShareStore,
  ShareApi,
} from "../../modules/household/composition.ts";
import {
  ShoppingApi,
  ShoppingListSettingsStore,
  ShoppingMapper,
  ShoppingStore,
} from "../../modules/shopping/composition.ts";
import type { FirebaseServices } from "../../shared/firebase/firebase.ts";
import { ConnectivityApi, ConnectivityStore } from "../connectivity/composition.ts";
import { ServiceWorkerApi, UpdateStore } from "../pwa/composition.ts";

/** Stores застосунку, по одному екземпляру на весь час роботи. */
export interface AppStores {
  auth: AuthStore;
  household: HouseholdStore;
  inviteShare: InviteShareStore;
  chemicals: ChemicalsStore;
  chemicalsListSettings: ListSettingsStore;
  shopping: ShoppingStore;
  shoppingListSettings: ShoppingListSettingsStore;
  connectivity: ConnectivityStore;
  update: UpdateStore;
}

/**
 * Api → маппер → store (ADR-027, ADR-028): єдине місце, де класи шарів отримують реалізації
 * своїх залежностей.
 */
export function createAppStores(firebase: FirebaseServices): AppStores {
  const householdApi = new HouseholdApi(firebase.db);
  const householdMapper = new HouseholdMapper();
  return {
    auth: new AuthStore(new AuthApi(firebase.auth), new AuthMapper()),
    household: new HouseholdStore(
      householdApi,
      householdMapper,
      new HouseholdCreationService(householdApi),
      new HouseholdJoiningService(householdApi, householdMapper),
    ),
    inviteShare: new InviteShareStore(new ShareApi()),
    chemicals: new ChemicalsStore(new ChemicalsApi(firebase.db), new ChemicalMapper()),
    chemicalsListSettings: new ListSettingsStore(),
    shopping: new ShoppingStore(new ShoppingApi(firebase.db), new ShoppingMapper()),
    shoppingListSettings: new ShoppingListSettingsStore(),
    connectivity: new ConnectivityStore(new ConnectivityApi()),
    update: new UpdateStore(new ServiceWorkerApi()),
  };
}
