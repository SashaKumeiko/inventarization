import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NewStockItem } from "../../types/newStockItem.ts";
import { belongingDocument, createTestStocksStore, itemDocument } from "./fakeStocksApi.ts";

const member = { householdId: "h1", uid: "u1" };
const noop = (): void => {};

/** Нова позиція: статус «є», «необхідно», без кількості. */
function newItem(
  name: string,
  category: string,
  module: NewStockItem["module"] = "chemicals",
): Omit<NewStockItem, "updatedBy"> {
  return { name, module, category, status: "ok", priority: "necessary", quantity: null };
}

describe("StocksStore", (): void => {
  let test: ReturnType<typeof createTestStocksStore>;

  const failures = (
    section: string,
  ): ReturnType<typeof test.store.state.getState>["failures"][string] | undefined =>
    test.store.state.getState().failures[section];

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
    test = createTestStocksStore();
    test.store.start(member);
  });

  afterEach((): void => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("обнуляє задану кількість при перемиканні на «Немає»", (): void => {
    test.notify({ i1: { ...itemDocument, status: "low", quantity: 2.5 } });
    test.store.setStatus("i1", "urgent");
    expect(test.setStatus).toHaveBeenCalledWith("h1", "i1", "urgent", "u1", true);
  });

  it("підписується на домогосподарство й показує позиції без пошкоджених", (): void => {
    expect(test.subscribe.mock.calls[0]?.[0]).toBe("h1");
    expect(test.store.state.getState()).toMatchObject({ items: [], loading: true });

    test.notify({ i1: itemDocument, i2: { ...itemDocument, status: "empty" } }, true);

    expect(test.store.state.getState()).toMatchObject({
      items: [{ id: "i1", name: "Порошок" }],
    });
  });

  it("кеш з позиціями видно одразу, але перелік підтверджує лише сервер; далі кеш завантаження не повертає", (): void => {
    test.notify({ i1: itemDocument }, true);
    expect(test.store.state.getState()).toMatchObject({
      items: [{ id: "i1" }],
      loading: true,
      awaitingServer: true,
    });

    test.notify({ i1: itemDocument });
    expect(test.store.state.getState()).toMatchObject({ loading: false, awaitingServer: false });

    test.notify({}, true);
    expect(test.store.state.getState()).toMatchObject({ items: [], loading: false });
  });

  it("запаси всіх розділів — в одному переліку, речі відкидає", (): void => {
    test.notify({
      i1: itemDocument,
      i2: { ...itemDocument, module: "pharmacy", category: "pain" },
      i3: { ...itemDocument, module: "groceries", category: "bread" },
      b1: belongingDocument,
    });

    expect(
      test.store.state.getState().items.map(({ id, module }): string => `${id} ${module}`),
    ).toEqual(["i1 chemicals", "i2 pharmacy", "i3 groceries"]);
  });

  it("у кеші лише речі — ще не порожній список запасів", (): void => {
    test.notify({ b1: belongingDocument }, true);

    expect(test.store.state.getState()).toMatchObject({
      items: [],
      loading: true,
      awaitingServer: true,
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
    vi.advanceTimersByTime(9_999);
    expect(test.store.state.getState().loadFailed).toBe(false);
    vi.advanceTimersByTime(1);
    expect(test.store.state.getState().loadFailed).toBe(true);

    test.notify({ i1: itemDocument });
    expect(test.store.state.getState()).toMatchObject({ loading: false, loadFailed: false });
  });

  it("після відповіді сервера відлік очікування помилки не дає", (): void => {
    test.notify({});
    vi.advanceTimersByTime(10_000);

    expect(test.store.state.getState().loadFailed).toBe(false);
  });

  it("після першої відмови чекає підтвердження записів і підписується знову", async (): Promise<void> => {
    const saved = holdPendingWrites();
    test.fail();
    await vi.advanceTimersByTimeAsync(0);
    expect(test.subscribe).toHaveBeenCalledOnce();

    saved.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(test.subscribe).toHaveBeenCalledTimes(2);
    test.notify({ i1: itemDocument });
    expect(test.store.state.getState()).toMatchObject({
      items: [{ id: "i1" }],
      loading: false,
      loadFailed: false,
    });
  });

  it("друга відмова — помилка; retry підписується з нуля", async (): Promise<void> => {
    test.fail();
    await vi.advanceTimersByTimeAsync(0);
    expect(test.store.state.getState().loadFailed).toBe(false);
    test.fail();
    expect(test.store.state.getState().loadFailed).toBe(true);

    test.store.retry();
    expect(test.subscribe).toHaveBeenCalledTimes(3);
    expect(test.store.state.getState()).toMatchObject({ loading: true, loadFailed: false });
  });

  it("retry під час очікування не дає подвійної підписки", async (): Promise<void> => {
    const saved = holdPendingWrites();
    test.fail();
    test.store.retry();
    saved.resolve();
    await vi.advanceTimersByTimeAsync(0);

    expect(test.subscribe).toHaveBeenCalledTimes(2);
  });

  it("вихід під час очікування: відхилене очікування нічого не підписує", async (): Promise<void> => {
    const saved = holdPendingWrites();
    test.fail();
    test.store.reset();
    saved.reject({ code: "cancelled" });
    await vi.advanceTimersByTimeAsync(0);

    expect(test.subscribe).toHaveBeenCalledOnce();
    expect(test.store.state.getState().loadFailed).toBe(false);
  });

  it("передає в api вибрані поля нової позиції від імені учасника", async (): Promise<void> => {
    await expect(
      test.store.add({
        ...newItem("Мило", "bathroom"),
        status: "low",
        priority: "desirable",
        quantity: 2.5,
      }),
    ).resolves.toBe(true);

    expect(test.add).toHaveBeenCalledExactlyOnceWith("h1", {
      name: "Мило",
      priority: "desirable",
      module: "chemicals",
      category: "bathroom",
      status: "low",
      inCart: false,
      quantity: 2.5,
      shoppingQuantity: 0,
      updatedBy: "u1",
    });
  });

  it("відхилений запис лишає назву для повідомлення до наступного додавання", async (): Promise<void> => {
    test.add.mockRejectedValueOnce({ code: "permission-denied" });
    await expect(test.store.add(newItem("Мило", "bathroom"))).resolves.toBe(false);
    expect(failures("chemicals")?.rejectedName).toBe("Мило");

    await expect(test.store.add(newItem("Губки", "kitchen"))).resolves.toBe(true);
    expect(failures("chemicals")?.rejectedName).toBeNull();
  });

  it("відмови кожного розділу — окремо: запис в іншому їх не ховає й не показує", async (): Promise<void> => {
    test.notify({
      i1: itemDocument,
      i2: { ...itemDocument, module: "pharmacy", category: "pain" },
    });
    test.add.mockRejectedValueOnce({ code: "permission-denied" });
    test.updateItem.mockRejectedValueOnce({ code: "permission-denied" });
    test.deleteItem.mockRejectedValueOnce({ code: "permission-denied" });
    await test.store.add(newItem("Мило", "bathroom"));
    test.store.updateItem("i1", { name: "Гель" });
    test.store.deleteItem("i2");
    await vi.advanceTimersByTimeAsync(0);
    await test.store.add(newItem("Хліб", "bread", "groceries"));

    expect(test.store.state.getState().failures).toEqual({
      chemicals: { rejectedName: "Мило", rejectedStatusId: null, editFailed: true },
      pharmacy: { rejectedName: null, rejectedStatusId: null, editFailed: true },
      groceries: { rejectedName: null, rejectedStatusId: null, editFailed: false },
    });

    test.store.updateItem("i2", { name: "Бинт" });
    expect(failures("pharmacy")?.editFailed).toBe(false);
    expect(failures("chemicals")?.editFailed).toBe(true);
  });

  it("відмову змінити статус прибирає лише нова спроба з тією ж позицією", async (): Promise<void> => {
    test.setStatus.mockRejectedValueOnce({ code: "permission-denied" });
    test.notify({ i1: itemDocument, i2: itemDocument });
    test.store.setStatus("i1", "low");
    await vi.advanceTimersByTimeAsync(0);
    expect(failures("chemicals")?.rejectedStatusId).toBe("i1");

    test.store.setStatus("i2", "low");
    expect(failures("chemicals")?.rejectedStatusId).toBe("i1");

    test.store.setStatus("i1", "low");
    expect(failures("chemicals")?.rejectedStatusId).toBeNull();
  });

  it("reset відписується, очищає стан і не чекає старого запису", async (): Promise<void> => {
    test.add.mockRejectedValueOnce({ code: "permission-denied" });
    test.notify({ i1: itemDocument });
    void test.store.add(newItem("Мило", "bathroom"));
    test.setStatus.mockRejectedValueOnce({ code: "permission-denied" });
    test.store.setStatus("i1", "low");
    test.store.reset();
    await vi.advanceTimersByTimeAsync(10_000);

    expect(test.unsubscribe).toHaveBeenCalledOnce();
    expect(test.store.state.getState()).toEqual({
      items: [],
      loading: true,
      awaitingServer: false,
      loadFailed: false,
      failures: {},
    });
  });
});
