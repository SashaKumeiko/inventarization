import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestShoppingStore, itemDocument } from "./fakeShoppingApi.ts";

describe("ShoppingStore", (): void => {
  let test: ReturnType<typeof createTestShoppingStore>;

  beforeEach((): void => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation((): void => {});
    test = createTestShoppingStore();
    test.store.start({ householdId: "h1" });
  });

  afterEach((): void => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("підписується на домогосподарство й показує позиції без пошкоджених", (): void => {
    expect(test.subscribe.mock.calls[0]?.[0]).toBe("h1");
    expect(test.store.state.getState()).toMatchObject({ items: [], loading: true });

    test.notify({ i1: itemDocument, i2: { ...itemDocument, status: "empty" } });

    expect(test.store.state.getState()).toMatchObject({
      items: [{ id: "i1", name: "Порошок", module: "chemicals", status: "low" }],
      loading: false,
    });
  });

  it("порожній кеш — ще не порожній список, а порожня відповідь сервера — вже так", (): void => {
    test.notify({}, true);
    expect(test.store.state.getState()).toMatchObject({ loading: true, awaitingServer: true });

    test.notify({});
    expect(test.store.state.getState()).toMatchObject({
      items: [],
      loading: false,
      awaitingServer: false,
    });
  });

  it("сервер мовчить 10 с — помилка, а пізня відповідь її прибирає", (): void => {
    vi.advanceTimersByTime(10_000);
    expect(test.store.state.getState().loadFailed).toBe(true);

    test.notify({ i1: itemDocument });
    expect(test.store.state.getState()).toMatchObject({ loading: false, loadFailed: false });
  });

  it("після першої відмови чекає підтвердження записів і підписується знову; друга — помилка", async (): Promise<void> => {
    test.fail();
    await vi.advanceTimersByTimeAsync(0);
    expect(test.waitForPendingWrites).toHaveBeenCalledOnce();
    expect(test.subscribe).toHaveBeenCalledTimes(2);
    expect(test.store.state.getState().loadFailed).toBe(false);

    test.fail();
    expect(test.store.state.getState().loadFailed).toBe(true);
    expect(test.subscribe).toHaveBeenCalledTimes(2);
  });

  it("«Спробувати ще» підписується заново", (): void => {
    test.store.retry();

    expect(test.unsubscribe).toHaveBeenCalledOnce();
    expect(test.subscribe).toHaveBeenCalledTimes(2);
  });

  it("reset відписується й очищає стан; повтор після нього не підписується", async (): Promise<void> => {
    test.notify({ i1: itemDocument });
    test.fail();
    test.store.reset();
    await vi.advanceTimersByTimeAsync(0);

    expect(test.unsubscribe).toHaveBeenCalledOnce();
    expect(test.subscribe).toHaveBeenCalledOnce();
    expect(test.store.state.getState()).toMatchObject({ items: [], loading: true });
  });
});
