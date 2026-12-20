import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestShoppingStore, itemDocument } from "./fakeShoppingApi.ts";

describe("ShoppingStore", (): void => {
  let test: ReturnType<typeof createTestShoppingStore>;

  beforeEach((): void => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation((): void => {});
    test = createTestShoppingStore();
    test.store.start({ householdId: "h1", uid: "u1" });
  });

  afterEach((): void => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("передає відмітку (ставить 1, якщо було 0) й завершує лише покупки з кошика", (): void => {
    test.notify({
      i1: { ...itemDocument, inCart: true },
      i2: itemDocument,
      i3: { ...itemDocument, shoppingQuantity: 2.5 },
    });
    test.store.setInCart("i2", true);
    expect(test.setInCart).toHaveBeenCalledWith("h1", "i2", true, "u1", 1);
    test.store.setInCart("i3", true);
    expect(test.setInCart).toHaveBeenCalledWith("h1", "i3", true, "u1");
    test.store.setInCart("i1", false);
    expect(test.setInCart).toHaveBeenCalledWith("h1", "i1", false, "u1");
    test.store.finishShopping();
    expect(test.finishShopping).toHaveBeenCalledExactlyOnceWith(
      "h1",
      [{ id: "i1", quantity: 0 }],
      "u1",
    );
  });

  it("відмова відмітки не показує помилки, а наступний знімок повертає дані сервера", async (): Promise<void> => {
    test.notify({ i1: itemDocument });
    test.setInCart.mockRejectedValueOnce(new Error("rejected"));
    test.store.setInCart("i1", true);
    await vi.advanceTimersByTimeAsync(0);
    test.notify({ i1: { ...itemDocument, status: "urgent", inCart: false } });
    expect(test.store.state.getState()).toMatchObject({
      items: [{ id: "i1", status: "urgent", inCart: false }],
      finishFailed: false,
    });
  });

  it("без відміток пакет не пишеться, а відмова завершення відображається", async (): Promise<void> => {
    test.notify({ i1: itemDocument });
    test.store.finishShopping();
    expect(test.finishShopping).not.toHaveBeenCalled();
    test.notify({ i1: { ...itemDocument, inCart: true } });
    test.finishShopping.mockRejectedValueOnce(new Error("rejected"));
    test.store.finishShopping();
    await vi.advanceTimersByTimeAsync(0);
    expect(test.store.state.getState()).toMatchObject({ finishing: false, finishFailed: true });
  });

  it("finishing — поки сервер не підтвердив пакет", async (): Promise<void> => {
    test.notify({ i1: { ...itemDocument, inCart: true } });
    let confirm: (() => void) | undefined;
    test.finishShopping.mockReturnValueOnce(
      new Promise<void>((resolve): void => {
        confirm = resolve;
      }),
    );
    test.store.finishShopping();
    expect(test.store.state.getState().finishing).toBe(true);
    confirm?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(test.store.state.getState()).toMatchObject({ finishing: false, finishFailed: false });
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

  it("речі (BEL-01) у список покупок не потрапляють, навіть зі статусом", (): void => {
    const { status: _, inCart: _inCart, ...stock } = itemDocument;
    test.notify({
      low: itemDocument,
      clothes: { ...stock, module: "clothes", category: "shoes" },
      withStatus: { ...itemDocument, module: "documents", category: "identity" },
    });

    expect(test.store.state.getState().items.map(({ id }): string => id)).toEqual(["low"]);
  });

  it("із загальної колекції показує всі «Мало» й «Немає», приховуючи «Є»", (): void => {
    test.notify({
      low1: itemDocument,
      low2: itemDocument,
      urgent1: { ...itemDocument, status: "urgent" },
      urgent2: { ...itemDocument, status: "urgent" },
      ok: { ...itemDocument, status: "ok" },
    });
    expect(test.store.state.getState().items.map(({ id }): string => id)).toEqual([
      "low1",
      "low2",
      "urgent1",
      "urgent2",
    ]);
    test.notify({ ok: itemDocument, urgent1: { ...itemDocument, status: "ok" } });
    expect(test.store.state.getState().items.map(({ id }): string => id)).toEqual(["ok"]);
  });

  it("кеш лише з позиціями «Є» не означає, що список порожній", (): void => {
    test.notify({ ok: { ...itemDocument, status: "ok" } }, true);
    expect(test.store.state.getState()).toMatchObject({ loading: true, awaitingServer: true });
    test.notify({ urgent: { ...itemDocument, status: "urgent" } });
    expect(test.store.state.getState().items).toMatchObject([{ id: "urgent", status: "urgent" }]);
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
