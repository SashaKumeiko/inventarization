import { LoginViewModel } from "../../modules/auth/composition.ts";
import { JoinViewModel, OnboardingViewModel } from "../../modules/household/composition.ts";
import type { RouterNavigation } from "../../shared/types/router.ts";
import { provide, ViewModelContainer } from "../../shared/viewmodel/ViewModelContainer.ts";
import { AccessGateViewModel } from "../access/composition.ts";
import { ErrorScreenViewModel } from "../error/composition.ts";
import { AppLayoutViewModel, RootLayoutViewModel } from "../layout/composition.ts";
import { UpdatePromptViewModel } from "../pwa/composition.ts";
import type { AppModule } from "../registry/types.ts";
import { SettingsViewModel } from "../settings/composition.ts";
import type { AppStores } from "./appStores.ts";

/**
 * Контейнер viewmodels (ADR-028): для кожного класу — фабрика з уже створеними stores, роутером
 * і реєстром модулів; параметри екрана (`access`) фабрика отримує від `useViewModel`. Новий
 * екран — рядок тут.
 */
export function createAppContainer(
  stores: AppStores,
  router: RouterNavigation,
  modules: readonly AppModule[],
): ViewModelContainer {
  return new ViewModelContainer([
    provide(LoginViewModel, () => new LoginViewModel(stores.auth)),
    provide(OnboardingViewModel, () => new OnboardingViewModel(stores.household, router)),
    provide(JoinViewModel, () => new JoinViewModel(stores.household)),
    provide(UpdatePromptViewModel, () => new UpdatePromptViewModel(stores.update)),
    provide(
      AccessGateViewModel,
      (access) => new AccessGateViewModel(stores.auth, stores.household, access),
    ),
    provide(ErrorScreenViewModel, () => new ErrorScreenViewModel(router)),
    provide(RootLayoutViewModel, () => new RootLayoutViewModel()),
    provide(AppLayoutViewModel, () => new AppLayoutViewModel(modules)),
    provide(SettingsViewModel, () => new SettingsViewModel(stores.auth, router, modules)),
  ]);
}
