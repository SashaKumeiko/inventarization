import { LoginScreen } from "../../modules/auth/index.ts";
import { LOGIN_PATH } from "../paths.ts";
import type { AppModule } from "../registry/types.ts";
import type { AppStores } from "./appStores.ts";

/**
 * Реєстр модулів застосунку (ADR-015, ADR-018). Новий модуль додається одним записом тут:
 * маршрути й секція налаштувань — з його `index.ts`, а `start` і `reset` викликають його store
 * з `stores`. Інші модулі не змінюються. Поки таких модулів немає (`auth` стартує з `main.tsx`,
 * ADR-018), `_stores` не використовуються; перші — HOUSE-02 і CHEM-02.
 */
export function createAppModules(_stores: AppStores): readonly AppModule[] {
  return [
    {
      id: "auth",
      routes: [{ path: LOGIN_PATH, access: "public", Component: LoginScreen }],
    },
  ];
}
