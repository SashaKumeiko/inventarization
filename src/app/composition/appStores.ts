import { AuthApi, AuthMapper, AuthStore } from "../../modules/auth/composition.ts";
import {
  BelongingMapper,
  BelongingsApi,
  BelongingsListSettingsStore,
  BelongingsStore,
} from "../../modules/belongings/composition.ts";
import {
  CatalogApi,
  CatalogMapper,
  CatalogRemovalService,
  CatalogStore,
} from "../../modules/catalog/composition.ts";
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
import {
  StockMapper,
  StocksApi,
  StocksColumnsStore,
  StocksListSettingsStore,
  StocksStore,
} from "../../modules/stocks/composition.ts";
import {
  TripApi,
  TripListSettingsStore,
  TripRoadSettingsStore,
  TripMapper,
  TripSelectionStore,
  TripStore,
} from "../../modules/trip/composition.ts";
import type { FirebaseServices } from "../../shared/firebase/firebase.ts";
import { ConnectivityApi, ConnectivityStore } from "../connectivity/composition.ts";
import { ServiceWorkerApi, UpdateStore } from "../pwa/composition.ts";

/** Stores застосунку, по одному екземпляру на весь час роботи. */
export interface AppStores {
  auth: AuthStore;
  household: HouseholdStore;
  inviteShare: InviteShareStore;
  /** Розділи й категорії «Запасів» і «Речей» (CAT-02). */
  catalog: CatalogStore;
  /** Запаси всіх розділів (CAT-04). */
  stocks: StocksStore;
  /** Сортування кожного розділу запасів. */
  stocksListSettings: StocksListSettingsStore;
  /** Видимі стовпці, спільні для розділів запасів. */
  stocksColumns: StocksColumnsStore;
  shopping: ShoppingStore;
  belongings: BelongingsStore;
  belongingsListSettings: BelongingsListSettingsStore;
  trip: TripStore;
  tripSelection: TripSelectionStore;
  tripListSettings: TripListSettingsStore;
  /** Сортування «В дорогу» (TRIP-04). */
  tripRoadSettings: TripRoadSettingsStore;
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
  const catalogApi = new CatalogApi(firebase.db);
  return {
    auth: new AuthStore(new AuthApi(firebase.auth), new AuthMapper()),
    household: new HouseholdStore(
      householdApi,
      householdMapper,
      new HouseholdCreationService(householdApi),
      new HouseholdJoiningService(householdApi, householdMapper),
    ),
    inviteShare: new InviteShareStore(new ShareApi()),
    catalog: new CatalogStore(
      catalogApi,
      new CatalogMapper(),
      new CatalogRemovalService(catalogApi),
    ),
    stocks: new StocksStore(new StocksApi(firebase.db), new StockMapper()),
    stocksListSettings: new StocksListSettingsStore(),
    stocksColumns: new StocksColumnsStore(),
    shopping: new ShoppingStore(new ShoppingApi(firebase.db), new ShoppingMapper()),
    shoppingListSettings: new ShoppingListSettingsStore(),
    belongings: new BelongingsStore(new BelongingsApi(firebase.db), new BelongingMapper()),
    belongingsListSettings: new BelongingsListSettingsStore(),
    trip: new TripStore(new TripApi(firebase.db), new TripMapper()),
    tripSelection: new TripSelectionStore(),
    tripListSettings: new TripListSettingsStore(),
    tripRoadSettings: new TripRoadSettingsStore(),
    connectivity: new ConnectivityStore(new ConnectivityApi()),
    update: new UpdateStore(new ServiceWorkerApi()),
  };
}
