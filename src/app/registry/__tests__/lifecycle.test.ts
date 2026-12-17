import { describe, expect, it } from "vitest";
import { createFakeAppStores } from "../../composition/__tests__/fakeAppStores.ts";
import { connectModules, resetModules, startModules } from "../lifecycle.ts";
import type { AppModule } from "../types.ts";

function recordingModules(calls: string[]): AppModule[] {
  return ["a", "b", "c"].map((id): AppModule => ({
    id,
    routes: [],
    start: ({ householdId }): void => {
      calls.push(`start ${id} ${householdId}`);
    },
    reset: (): void => {
      calls.push(`reset ${id}`);
    },
  }));
}

describe("життєвий цикл модулів", (): void => {
  it("start — у порядку реєстрації, з householdId", (): void => {
    const calls: string[] = [];
    startModules(recordingModules(calls), { householdId: "h1" });

    expect(calls).toEqual(["start a h1", "start b h1", "start c h1"]);
  });

  it("reset — у зворотному порядку", (): void => {
    const calls: string[] = [];
    resetModules(recordingModules(calls));

    expect(calls).toEqual(["reset c", "reset b", "reset a"]);
  });
});

/** Модуль household (без start) і модуль даних items над fake stores, зв'язані connectModules. */
function connect(): { calls: string[]; fake: ReturnType<typeof createFakeAppStores> } {
  const calls: string[] = [];
  const fake = createFakeAppStores();
  const modules: AppModule[] = [
    {
      id: "household",
      routes: [],
      reset: (): void => {
        calls.push("reset household");
      },
    },
    {
      id: "items",
      routes: [],
      start: ({ householdId }): void => {
        calls.push(`start items ${householdId}`);
      },
      reset: (): void => {
        calls.push("reset items");
      },
    },
  ];
  connectModules(fake.stores.auth, fake.stores.household, modules);
  return { calls, fake };
}

describe("auth → household → модулі", (): void => {
  it("вхід завантажує домогосподарство й один раз запускає модулі даних", (): void => {
    const { calls, fake } = connect();
    fake.setSignedIn(true);
    fake.setSignedIn(true);

    expect(fake.stores.household.state.getState().household?.id).toBe("h1");
    expect(calls).toEqual(["start items h1"]);
  });

  it("домогосподарство зникло без виходу — зупиняються лише модулі даних", (): void => {
    const { calls, fake } = connect();
    fake.setSignedIn(true);
    fake.notifyProfile(null);

    expect(fake.stores.household.state.getState().household).toBeNull();
    expect(calls).toEqual(["start items h1", "reset items"]);
  });

  it("вихід скидає всі модулі у зворотному порядку", async (): Promise<void> => {
    const { calls, fake } = connect();
    fake.setSignedIn(true);
    await fake.stores.auth.signOut();

    expect(calls).toEqual(["start items h1", "reset items", "reset household"]);
  });
});
