import type { AppModule } from "./types.ts";

/**
 * Реєстр модулів застосунку (ADR-015, ADR-018). Новий модуль додається одним записом тут:
 * маршрути, секція налаштувань, `start` і `reset` беруться з його `index.ts`, інші модулі
 * не змінюються. Перші модулі з'являться в AUTH-01, HOUSE-02 і CHEM-02.
 */
export const appModules: readonly AppModule[] = [];
