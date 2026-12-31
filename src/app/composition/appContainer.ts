import { LoginViewModel } from "../../modules/auth/composition.ts";
import { BelongingsSectionViewModel } from "../../modules/belongings/composition.ts";
import { belongingSectionPath } from "../../modules/belongings/index.ts";
import { SectionsViewModel } from "../../modules/catalog/composition.ts";
import type { CatalogPage, CatalogSection } from "../../modules/catalog/index.ts";
import {
  HouseholdSettingsViewModel,
  JoinViewModel,
  OnboardingViewModel,
} from "../../modules/household/composition.ts";
import { ShoppingListViewModel } from "../../modules/shopping/composition.ts";
import { StocksSectionViewModel } from "../../modules/stocks/composition.ts";
import { stockSectionPath } from "../../modules/stocks/index.ts";
import {
  TripRoadViewModel,
  TripSectionViewModel,
  TripViewModel,
} from "../../modules/trip/composition.ts";
import type { RouterNavigation } from "../../shared/types/router.ts";
import { provide, ViewModelContainer } from "../../shared/viewmodel/ViewModelContainer.ts";
import { AccessGateViewModel } from "../access/composition.ts";
import { ErrorScreenViewModel } from "../error/composition.ts";
import { AppLayoutViewModel, RootLayoutViewModel } from "../layout/composition.ts";
import { UpdatePromptViewModel } from "../pwa/composition.ts";
import { SETTINGS_SECTIONS_PATH } from "../paths.ts";
import type { AppModule } from "../registry/types.ts";
import { AccountViewModel } from "../settings/composition.ts";
import type { AppStores } from "./appStores.ts";

/** Адреса розділу на його сторінці — «Запаси» чи «Речі»: туди веде порожній розділ «Валізи». */
function sourceSectionPath({ page, id }: CatalogSection): string {
  return page === "stocks" ? stockSectionPath(id) : belongingSectionPath(id);
}

/** Адреса керування розділами сторінки `page` у «Налаштуваннях». */
function catalogPagePath(page: CatalogPage): string {
  return `${SETTINGS_SECTIONS_PATH}/${page}`;
}

/**
 * Контейнер viewmodels (ADR-028): для кожного класу — фабрика з уже створеними stores, роутером
 * і реєстром модулів; параметри екрана (`access`, `section`, `page`) фабрика отримує від
 * `useViewModel`. Новий екран — рядок тут.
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
      StocksSectionViewModel,
      (section): StocksSectionViewModel =>
        new StocksSectionViewModel(
          stores.stocks,
          stores.stocksListSettings.forSection(section),
          stores.stocksColumns,
          stores.connectivity.state,
          stores.catalog.state,
          section,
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
          stores.catalog.state,
          stockSectionPath,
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
      SectionsViewModel,
      (page): SectionsViewModel => new SectionsViewModel(stores.catalog, catalogPagePath, page),
    ),
    provide(
      TripViewModel,
      (section): TripViewModel =>
        new TripViewModel(
          stores.trip,
          stores.tripSelection,
          stores.connectivity.state,
          stores.catalog.state,
          section,
        ),
    ),
    provide(
      TripRoadViewModel,
      (): TripRoadViewModel =>
        new TripRoadViewModel(
          stores.trip,
          stores.tripSelection,
          stores.tripRoadSettings,
          router,
          stores.catalog.state,
        ),
    ),
    provide(
      TripSectionViewModel,
      (section): TripSectionViewModel =>
        new TripSectionViewModel(
          stores.trip,
          stores.tripSelection,
          stores.tripListSettings,
          router,
          stores.catalog.state,
          sourceSectionPath,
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
