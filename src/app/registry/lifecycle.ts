import type { AppModule, ModuleContext } from "./types.ts";

/** Запускає модулі в порядку реєстрації, коли відоме домогосподарство (ADR-018). */
export function startModules(modules: readonly AppModule[], context: ModuleContext): void {
  for (const module of modules) {
    module.start?.(context);
  }
}

/**
 * Скидає модулі у зворотному порядку: модуль, що читає інший через його `index.ts`,
 * зупиняється раніше за нього. Викликається при виході до `signOut` (AUTH-05).
 */
export function resetModules(modules: readonly AppModule[]): void {
  for (const module of modules.toReversed()) {
    module.reset?.();
  }
}
