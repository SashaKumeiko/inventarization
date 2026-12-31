import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  belongingDocument,
  createTestBelongingsStore,
  stockDocument,
} from "./fakeBelongingsApi.ts";

const member = { householdId: "h1", uid: "u1" };
const noop = (): void => {};

describe("BelongingsStore", (): void => {
  let test: ReturnType<typeof createTestBelongingsStore>;

  /** Очікування записів триває, доки тест сам його не завершить. */
  function holdPendingWrites(): { resolve: () => void; reject: (error: unknown) => void } {
    let resolve = noop;
    let reject: (error: unknown) => void = noop;
    const promise = new Promise<void>((onSaved, onRejected): void => {
      resolve = onSaved;
      reject = onRejected;
    });
    test.waitForPendingWrites.mockReturnValueOnce(promise);
    return { resolve, reject };
  }

  beforeEach((): void => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation((): void => {});
    test = createTestBelongingsStore();
    test.store.start(member);
  });

  afterEach((): void => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("підписується на домогосподарство й показує речі всіх розділів, зокрема невідомих, без запасів і пошкоджених", (): void => {
    expect(test.subscribe.mock.calls[0]?.[0]).toBe("h1");
    expect(test.store.state.getState()).toMatchObject({ items: [], loading: true });

    test.notify({
      b1: belongingDocument,
      b2: { ...belongingDocument, module: "toys", category: "plush" },
      b3: { ...belongingDocument, module: "Books000000000000000", category: "other" },
      b4: { ...belongingDocument, name: 1 },
      i1: stockDocument,
    });

    expect(test.store.state.getState()).toMatchObject({
      items: [
        { id: "b1", module: "clothes", category: "shoes" },
        { id: "b2", module: "toys", category: "plush" },
        { id: "b3", module: "Books000000000000000", category: "other" },
      ],
      loading: false,
    });
    expect(test.store.state.getState().items).toHaveLength(3);
  });

  it("наступний знімок замінює речі", (): void => {
    test.notify({ b1: belongingDocument });
    test.notify({ b1: { ...belongingDocument, name: "Черевики" } });

    expect(test.store.state.getState().items).toMatchObject([{ id: "b1", name: "Черевики" }]);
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

  it("у кеші лише запаси — чи є речі, знає сервер", (): void => {
    test.notify({ i1: stockDocument }, true);
    expect(test.store.state.getState()).toMatchObject({ loading: true, awaitingServer: true });

    test.notify({ i1: stockDocument });
    expect(test.store.state.getState()).toMatchObject({
      items: [],
      loading: false,
      awaitingServer: false,
    });
  });

  it("сервер мовчить 10 с — помилка, а пізня відповідь її прибирає", (): void => {
    vi.advanceTimersByTime(9_999);
    expect(test.store.state.getState().loadFailed).toBe(false);
    vi.advanceTimersByTime(1);
    expect(test.store.state.getState().loadFailed).toBe(true);

    test.notify({ b1: belongingDocument });
    expect(test.store.state.getState()).toMatchObject({ loading: false, loadFailed: false });
  });

  it("після першої відмови чекає підтвердження записів і підписується знову", async (): Promise<void> => {
    const saved = holdPendingWrites();
    test.fail();
    await vi.advanceTimersByTimeAsync(0);
    expect(test.subscribe).toHaveBeenCalledOnce();

    saved.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(test.subscribe).toHaveBeenCalledTimes(2);
  });

  it("друга відмова — помилка; retry підписується з нуля", async (): Promise<void> => {
    test.fail();
    await vi.advanceTimersByTimeAsync(0);
    test.fail();
    expect(test.store.state.getState().loadFailed).toBe(true);

    test.store.retry();
    expect(test.subscribe).toHaveBeenCalledTimes(3);
    expect(test.store.state.getState()).toMatchObject({ loading: true, loadFailed: false });
  });

  it("вихід під час очікування: відхилене очікування нічого не підписує", async (): Promise<void> => {
    const saved = holdPendingWrites();
    test.fail();
    test.store.reset();
    saved.reject({ code: "cancelled" });
    await vi.advanceTimersByTimeAsync(0);

    expect(test.subscribe).toHaveBeenCalledOnce();
  });

  it("додає річ з автором і лише полями речі", async (): Promise<void> => {
    await expect(
      test.store.add({ name: "Паспорт Олі", module: "documents", category: "identity" }),
    ).resolves.toBe(true);

    expect(test.add).toHaveBeenCalledWith("h1", {
      name: "Паспорт Олі",
      module: "documents",
      category: "identity",
      updatedBy: "u1",
    });
  });

  it("відмова сервера зберегти річ лишає її назву", async (): Promise<void> => {
    test.add.mockRejectedValueOnce({ code: "permission-denied" });

    await expect(
      test.store.add({ name: "Рюкзак", module: "otherBelongings", category: "bags" }),
    ).resolves.toBe(false);
    expect(test.store.state.getState().rejectedName).toBe("Рюкзак");
  });

  it("змінює лише передані поля і не пише порожніх змін", (): void => {
    test.store.updateItem("b1", { category: "sport" });
    test.store.updateItem("b1", {});

    expect(test.updateItem).toHaveBeenCalledOnce();
    expect(test.updateItem).toHaveBeenCalledWith("h1", "b1", { category: "sport" }, "u1");
  });

  it("відмова змінити чи видалити — editFailed", async (): Promise<void> => {
    test.updateItem.mockRejectedValueOnce({ code: "permission-denied" });
    test.store.updateItem("b1", { name: "Кеди" });
    await vi.advanceTimersByTimeAsync(0);
    expect(test.store.state.getState().editFailed).toBe(true);

    test.deleteItem.mockRejectedValueOnce({ code: "permission-denied" });
    test.store.deleteItem("b1");
    expect(test.store.state.getState().editFailed).toBe(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(test.deleteItem).toHaveBeenCalledWith("h1", "b1");
    expect(test.store.state.getState().editFailed).toBe(true);
  });

  it("reset відписується, очищає стан, а дії без учасника нічого не пишуть", async (): Promise<void> => {
    test.notify({ b1: belongingDocument });
    test.store.reset();

    expect(test.unsubscribe).toHaveBeenCalledOnce();
    expect(test.store.state.getState()).toMatchObject({ items: [], loading: true });
    await expect(
      test.store.add({ name: "Кеди", module: "clothes", category: "shoes" }),
    ).resolves.toBe(false);
    test.store.updateItem("b1", { name: "Кеди" });
    test.store.deleteItem("b1");
    expect(test.add).not.toHaveBeenCalled();
    expect(test.updateItem).not.toHaveBeenCalled();
    expect(test.deleteItem).not.toHaveBeenCalled();
  });
});
