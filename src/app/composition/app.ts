import { createBrowserRouter, type DataRouter } from "react-router";
import type { FirebaseServices } from "../../shared/firebase/firebase.ts";
import type { ViewModelContainer } from "../../shared/viewmodel/ViewModelContainer.ts";
import { connectModules } from "../registry/lifecycle.ts";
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
  /** Запускає stores і зв'язку auth → household → модулі; викликається один раз із `main.tsx`. */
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
  return {
    stores,
    router,
    container: createAppContainer(stores, router, modules),
    start: (): void => {
      connectModules(stores.auth, stores.household, modules);
      stores.connectivity.start();
      // Мережа повернулася: Firestore знову оновлюватиме токен, тож перевіряємо сесію (AUTH-06).
      stores.connectivity.state.subscribe((state, previous): void => {
        if (state.online && !previous.online) {
          void stores.auth.verifySession();
        }
      });
      stores.auth.start();
    },
  };
}
