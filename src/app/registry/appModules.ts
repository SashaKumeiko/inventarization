import { LoginScreen } from "../../modules/auth/index.ts";
import { LOGIN_PATH } from "../paths.ts";
import type { AppModule } from "./types.ts";

/**
 * Реєстр модулів застосунку (ADR-015, ADR-018). Новий модуль додається одним записом тут:
 * маршрути, секція налаштувань, `start` і `reset` беруться з його `index.ts`, інші модулі
 * не змінюються.
 */
export const appModules: readonly AppModule[] = [
  {
    id: "auth",
    routes: [{ path: LOGIN_PATH, access: "public", Component: LoginScreen }],
  },
];
