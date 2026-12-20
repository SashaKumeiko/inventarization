import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ItemEditorValues } from "../../../../shared/types/itemChanges.ts";
import type { ChemicalCategory } from "../../types/categories.ts";
import { createTestChemicalsStore, itemDocument } from "./fakeChemicalsApi.ts";

const member = { householdId: "h1", uid: "u1" };
const noop = (): void => {};

/** Нова позиція: статус «є», «необхідно», без кількості. */
function newItem(name: string, category: ChemicalCategory): ItemEditorValues<ChemicalCategory> {
  return { name, category, status: "ok", priority: "necessary", quantity: null };
}

describe("ChemicalsStore", (): void => {
  let test: ReturnType<typeof createTestChemicalsStore>;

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
    test = createTestChemicalsStore();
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

  it("передає в api вибрані поля нової позиції", async (): Promise<void> => {
    await expect(test.store.add(newItem("Мило", "bathroom"))).resolves.toBe(true);

    expect(test.add).toHaveBeenCalledExactlyOnceWith("h1", {
      name: "Мило",
      priority: "necessary",
      module: "chemicals",
      category: "bathroom",
      status: "ok",
      inCart: false,
      quantity: null,
      shoppingQuantity: 0,
      updatedBy: "u1",
    });

    await expect(
      test.store.add({ ...newItem("Губки", "kitchen"), status: "urgent" }),
    ).resolves.toBe(true);
    expect(test.add.mock.calls[1]?.[1]).toMatchObject({
      name: "Губки",
      category: "kitchen",
      status: "urgent",
    });
  });

  it("передає в api потребу й кількість нової позиції", async (): Promise<void> => {
    await expect(
      test.store.add({ ...newItem("Мило", "bathroom"), priority: "desirable", quantity: 2.5 }),
    ).resolves.toBe(true);

    expect(test.add.mock.calls[0]?.[1]).toMatchObject({ priority: "desirable", quantity: 2.5 });
  });

  it("відхилений запис лишає назву для повідомлення до наступного додавання", async (): Promise<void> => {
    test.add.mockRejectedValueOnce({ code: "permission-denied" });
    await expect(test.store.add(newItem("Мило", "bathroom"))).resolves.toBe(false);
    expect(test.store.state.getState().rejectedName).toBe("Мило");

    await expect(test.store.add(newItem("Губки", "kitchen"))).resolves.toBe(true);
    expect(test.store.state.getState().rejectedName).toBeNull();
  });

  it("відмову змінити статус прибирає лише нова спроба з тією ж позицією", async (): Promise<void> => {
    test.setStatus.mockRejectedValueOnce({ code: "permission-denied" });
    test.store.setStatus("i1", "low");
    await vi.advanceTimersByTimeAsync(0);
    expect(test.store.state.getState().rejectedStatusId).toBe("i1");

    test.store.setStatus("i2", "low");
    expect(test.store.state.getState().rejectedStatusId).toBe("i1");

    test.store.setStatus("i1", "low");
    expect(test.store.state.getState().rejectedStatusId).toBeNull();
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
      rejectedName: null,
      rejectedStatusId: null,
      editFailed: false,
    });
  });
});
