import { createBrowserRouter, type DataRouter } from "react-router";
import type { FirebaseServices } from "../../shared/firebase/firebase.ts";
import type { ViewModelContainer } from "../../shared/viewmodel/ViewModelContainer.ts";
import { resetModules, startModules } from "../registry/lifecycle.ts";
import { createAppContainer } from "./appContainer.ts";
import { createAppModules } from "./appModules.ts";
import { createAppRoutes } from "./appRoutes.tsx";
import { type AppStores, createAppStores } from "./appStores.ts";

/** Усе, що корінь композиції створює один раз на весь час роботи застосунку. */
export interface AppComposition {
  stores: AppStores;
  /** Роутер застосунку: його рендерить `App`, а viewmodels отримують для `navigate()`. */
  router: DataRouter;
  container: ViewModelContainer;
  start: () => void;
}

/**
 * Корінь композиції (ADR-027, ADR-028): stores над `firebase`, реєстр модулів над stores
 * (`start`/`reset`), роутер і контейнер viewmodels. Викликає один раз `main.tsx` і передає
 * результат далі; глобального екземпляра немає.
 */
export function createApp(firebase: FirebaseServices): AppComposition {
  const stores = createAppStores(firebase);
  const modules = createAppModules(stores);
  const router = createBrowserRouter(createAppRoutes(modules));
  let started = false;
  let activeHouseholdId: string | null = null;
  const start = () => {
    if (started) {
      return;
    }
    started = true;
    stores.auth.state.subscribe(() => {
      const { status, user } = stores.auth.state.getState();
      if (status === "signedIn" && user) {
        stores.household.start(user.uid);
      } else if (status === "signedOut") {
        resetModules(modules);
      }
    });
    stores.household.state.subscribe(() => {
      const household = stores.household.state.getState().household;
      if (!household) {
        activeHouseholdId = null;
        return;
      }
      if (household.id !== activeHouseholdId) {
        activeHouseholdId = household.id;
        startModules(modules, { householdId: household.id });
      }
    });
    stores.auth.start();
  };
  return {
    stores,
    router,
    container: createAppContainer(stores, router, modules),
    start,
  };
}
