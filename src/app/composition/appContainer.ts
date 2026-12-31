import { PharmacyListViewModel } from "../../modules/pharmacy/composition.ts";
import { GroceriesListViewModel } from "../../modules/groceries/composition.ts";
import { LoginViewModel } from "../../modules/auth/composition.ts";
import { BelongingsSectionViewModel } from "../../modules/belongings/composition.ts";
import { belongingSectionPath } from "../../modules/belongings/index.ts";
import { ChemicalsListViewModel } from "../../modules/chemicals/composition.ts";
import {
  HouseholdSettingsViewModel,
  JoinViewModel,
  OnboardingViewModel,
} from "../../modules/household/composition.ts";
import { ShoppingListViewModel } from "../../modules/shopping/composition.ts";
import {
  TripRoadViewModel,
  TripSectionViewModel,
  TripViewModel,
} from "../../modules/trip/composition.ts";
import type { TripItemSection } from "../../modules/trip/index.ts";
import type { RouterNavigation } from "../../shared/types/router.ts";
import { provide, ViewModelContainer } from "../../shared/viewmodel/ViewModelContainer.ts";
import { AccessGateViewModel } from "../access/composition.ts";
import { ErrorScreenViewModel } from "../error/composition.ts";
import { AppLayoutViewModel, RootLayoutViewModel } from "../layout/composition.ts";
import { CHEMICALS_PATH, GROCERIES_PATH, PHARMACY_PATH } from "../paths.ts";
import { UpdatePromptViewModel } from "../pwa/composition.ts";
import type { AppModule } from "../registry/types.ts";
import { AccountViewModel } from "../settings/composition.ts";
import type { AppStores } from "./appStores.ts";

/** Розділи «Запасів» і «Речей» з тими самими позиціями, що й розділи «Валізи»: туди веде порожній розділ. */
const TRIP_SOURCE_PATHS: Record<TripItemSection, string> = {
  clothes: belongingSectionPath("clothes"),
  hygiene: belongingSectionPath("hygiene"),
  electronics: belongingSectionPath("electronics"),
  documents: belongingSectionPath("documents"),
  toys: belongingSectionPath("toys"),
  otherBelongings: belongingSectionPath("otherBelongings"),
  pharmacy: PHARMACY_PATH,
  chemicals: CHEMICALS_PATH,
  groceries: GROCERIES_PATH,
};

/**
 * Контейнер viewmodels (ADR-028): для кожного класу — фабрика з уже створеними stores, роутером
 * і реєстром модулів; параметри екрана (`access`, `section`) фабрика отримує від `useViewModel`. Новий
 * екран — рядок тут.
 */
export function createAppContainer(
  stores: AppStores,
  router: RouterNavigation,
  modules: readonly AppModule[],
): ViewModelContainer {
  return new ViewModelContainer([
    provide(LoginViewModel, (): LoginViewModel => new LoginViewModel(stores.auth)),
    provide(
      OnboardingViewModel,
      (): OnboardingViewModel => new OnboardingViewModel(stores.household, router),
    ),
    provide(JoinViewModel, (): JoinViewModel => new JoinViewModel(stores.household, router)),
    provide(
      HouseholdSettingsViewModel,
      (): HouseholdSettingsViewModel =>
        new HouseholdSettingsViewModel(stores.household, stores.inviteShare),
    ),
    provide(
      ChemicalsListViewModel,
      (): ChemicalsListViewModel =>
        new ChemicalsListViewModel(
          stores.chemicals,
          stores.chemicalsListSettings,
          stores.inventoryColumns,
          stores.connectivity.state,
        ),
    ),
    provide(
      PharmacyListViewModel,
      (): PharmacyListViewModel =>
        new PharmacyListViewModel(
          stores.pharmacy,
          stores.pharmacyListSettings,
          stores.inventoryColumns,
          stores.connectivity.state,
        ),
    ),
    provide(
      GroceriesListViewModel,
      (): GroceriesListViewModel =>
        new GroceriesListViewModel(
          stores.groceries,
          stores.groceriesListSettings,
          stores.inventoryColumns,
          stores.connectivity.state,
        ),
    ),
    provide(
      ShoppingListViewModel,
      (): ShoppingListViewModel =>
        new ShoppingListViewModel(
          stores.shopping,
          stores.shoppingListSettings,
          stores.connectivity.state,
          router,
          CHEMICALS_PATH,
        ),
    ),
    provide(
      BelongingsSectionViewModel,
      (section): BelongingsSectionViewModel =>
        new BelongingsSectionViewModel(
          stores.belongings,
          stores.belongingsListSettings,
          stores.connectivity.state,
          stores.catalog.state,
          section,
        ),
    ),
    provide(
      TripViewModel,
      (section): TripViewModel =>
        new TripViewModel(stores.trip, stores.tripSelection, stores.connectivity.state, section),
    ),
    provide(
      TripRoadViewModel,
      (): TripRoadViewModel =>
        new TripRoadViewModel(stores.trip, stores.tripSelection, stores.tripRoadSettings, router),
    ),
    provide(
      TripSectionViewModel,
      (section): TripSectionViewModel =>
        new TripSectionViewModel(
          stores.trip,
          stores.tripSelection,
          stores.tripListSettings,
          router,
          TRIP_SOURCE_PATHS,
          section,
        ),
    ),
    provide(
      UpdatePromptViewModel,
      (): UpdatePromptViewModel => new UpdatePromptViewModel(stores.update),
    ),
    provide(
      AccessGateViewModel,
      (access): AccessGateViewModel =>
        new AccessGateViewModel(stores.auth, stores.household, stores.connectivity, access),
    ),
    provide(ErrorScreenViewModel, (): ErrorScreenViewModel => new ErrorScreenViewModel(router)),
    provide(
      RootLayoutViewModel,
      (): RootLayoutViewModel => new RootLayoutViewModel(modules, stores.catalog.state),
    ),
    provide(
      AppLayoutViewModel,
      (): AppLayoutViewModel =>
        new AppLayoutViewModel(
          stores.connectivity,
          modules,
          stores.shopping.state,
          stores.catalog.state,
        ),
    ),
    provide(
      AccountViewModel,
      (): AccountViewModel => new AccountViewModel(stores.auth, stores.household, router, modules),
    ),
  ]);
}
