import type { AuthStore } from "../../modules/auth/index.ts";
import type { HouseholdStore } from "../../modules/household/index.ts";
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

/** Зупиняє лише модулі даних (зі `start`) у зворотному порядку; `household` лишається. */
function stopDataModules(modules: readonly AppModule[]): void {
  for (const module of modules.toReversed()) {
    if (module.start) {
      module.reset?.();
    }
  }
}

/**
 * Auth → household → модулі (ADR-018): вхід запускає `household`, відоме домогосподарство —
 * модулі даних. Якщо домогосподарство зникло чи змінилося без виходу, модулі даних
 * зупиняються, а запускаються знову лише для нового id. Вихід скидає всі модулі.
 */
export function connectModules(
  auth: AuthStore,
  household: HouseholdStore,
  modules: readonly AppModule[],
): () => void {
  let activeHouseholdId: string | null = null;
  let signedOut = false;
  const unsubscribeAuth = auth.state.subscribe((): void => {
    const { status, user } = auth.state.getState();
    if (status === "signedIn" && user) {
      signedOut = false;
      household.start(user.uid);
    } else if (status === "signedOut" && !signedOut) {
      // Стан входу змінюється й після виходу (signingOut), а скидаємо модулі один раз.
      signedOut = true;
      activeHouseholdId = null;
      resetModules(modules);
    }
  });
  const unsubscribeHousehold = household.state.subscribe((): void => {
    const householdId = household.state.getState().household?.id ?? null;
    const uid = auth.state.getState().user?.uid;
    if (householdId === activeHouseholdId) {
      return;
    }
    if (activeHouseholdId) {
      stopDataModules(modules);
    }
    activeHouseholdId = householdId;
    if (householdId && uid) {
      startModules(modules, { householdId, uid });
    }
  });
  return (): void => {
    unsubscribeAuth();
    unsubscribeHousehold();
  };
}
