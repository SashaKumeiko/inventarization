import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  householdDocument,
  inviteDocument,
  profileDocument,
} from "../../mappers/__tests__/documents.ts";
import { createTestHouseholdStore } from "./fakeHouseholdApi.ts";

const denied = { code: "permission-denied", message: "Missing or insufficient permissions." };
const offline = {
  code: "unavailable",
  message: "Failed to get document because the client is offline.",
};

describe("HouseholdStore", (): void => {
  let test: ReturnType<typeof createTestHouseholdStore>;

  beforeEach((): void => {
    test = createTestHouseholdStore();
    vi.spyOn(console, "error").mockImplementation((): void => {});
  });

  afterEach((): void => {
    vi.restoreAllMocks();
  });

  describe("завантаження", (): void => {
    it("підписується на профіль і переходить до підписки на його домогосподарство", (): void => {
      test.store.start("u1");
      expect(test.store.state.getState()).toMatchObject({ loading: true, household: null });

      test.notifyProfile(profileDocument);
      expect(test.api.subscribeHousehold).toHaveBeenCalledWith(
        "h1",
        expect.any(Function),
        expect.any(Function),
      );
      expect(test.store.state.getState().loading).toBe(true);

      test.notifyHousehold(householdDocument);
      expect(test.store.state.getState()).toMatchObject({
        household: { id: "h1", name: "Наш дім", memberIds: ["u1"] },
        loading: false,
        loadError: null,
      });
    });

    it("ім'я з профілю оновлюється з кожним знімком, без повторної підписки на домогосподарство", (): void => {
      test.store.start("u1");
      expect(test.store.state.getState().displayName).toBeNull();

      test.notifyProfile(profileDocument);
      test.notifyHousehold(householdDocument);
      expect(test.store.state.getState().displayName).toBe(profileDocument.displayName);

      test.notifyProfile({ ...profileDocument, displayName: "Олена" });
      expect(test.store.state.getState().displayName).toBe("Олена");
      expect(test.api.subscribeHousehold).toHaveBeenCalledTimes(1);

      test.notifyProfile(null);
      expect(test.store.state.getState().displayName).toBeNull();
    });

    it("відсутній профіль, підтверджений сервером, завершує завантаження без домогосподарства", (): void => {
      test.store.start("u1");
      test.notifyProfile(null);

      expect(test.store.state.getState()).toMatchObject({
        household: null,
        loading: false,
        awaitingServer: false,
        loadError: null,
      });
    });

    it("відсутній у кеші профіль — ще не відомий: завантаження триває до відповіді сервера", (): void => {
      test.store.start("u1");
      test.notifyProfile(null, { fromCache: true });

      expect(test.store.state.getState()).toMatchObject({ loading: true, awaitingServer: true });

      test.notifyProfile(null);
      expect(test.store.state.getState()).toMatchObject({ loading: false, awaitingServer: false });
    });

    it("підтверджена сервером відсутність профілю не забувається, коли мережа зникає", (): void => {
      test.store.start("u1");
      test.notifyProfile(null);
      test.notifyProfile(null, { fromCache: true });

      expect(test.store.state.getState()).toMatchObject({
        household: null,
        loading: false,
        awaitingServer: false,
      });
    });

    it("скасований локальний профіль повертає на онбординг, навіть якщо знімок — з кешу", (): void => {
      test.store.start("u1");
      test.notifyProfile(null);
      test.notifyProfile(profileDocument, { hasPendingWrites: true, fromCache: true });
      test.notifyHousehold(householdDocument, { hasPendingWrites: true, fromCache: true });
      test.notifyProfile(null, { fromCache: true });

      expect(test.store.state.getState()).toMatchObject({ household: null, loading: false });
    });

    it.each([
      { name: "інший акаунт", restart: (): void => test.store.start("u2") },
      { name: "повторна спроба", restart: (): void => test.store.retry() },
    ])("$name: відповідь сервера для попередньої підписки не враховується", ({ restart }): void => {
      test.store.start("u1");
      test.notifyProfile(null);
      restart();
      test.notifyProfile(null, { fromCache: true });

      expect(test.store.state.getState()).toMatchObject({ loading: true, awaitingServer: true });
    });

    it("учасник із завантаженими даними бачить їх і після втрати мережі", (): void => {
      test.store.start("u1");
      test.notifyProfile(profileDocument);
      test.notifyHousehold(householdDocument);
      test.notifyProfile(profileDocument, { fromCache: true });
      test.notifyHousehold(householdDocument, { fromCache: true });

      expect(test.store.state.getState()).toMatchObject({
        household: { id: "h1" },
        loading: false,
        awaitingServer: false,
      });
    });

    it("відсутнє в кеші домогосподарство теж чекає сервера, а підтверджено відсутнє — помилка", (): void => {
      test.store.start("u1");
      test.notifyProfile(profileDocument);
      test.notifyHousehold(null, { fromCache: true });
      expect(test.store.state.getState()).toMatchObject({ loading: true, awaitingServer: true });

      test.notifyHousehold(null);
      expect(test.store.state.getState()).toMatchObject({
        household: null,
        loading: false,
        loadError: "unknown",
      });
    });

    it("пошкоджений документ — вид помилки без технічних деталей; деталі — в консоль", (): void => {
      test.store.start("u1");
      test.notifyProfile(profileDocument);
      test.notifyHousehold({ ...householdDocument, memberIds: null });

      expect(test.store.state.getState()).toMatchObject({ household: null, loadError: "unknown" });
      expect(console.error).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringMatching(/households\/h1.*memberIds/) }),
      );
    });

    it("reset відписується від обох документів і повертає початковий стан", (): void => {
      test.store.start("u1");
      test.notifyProfile(profileDocument);
      test.notifyHousehold(householdDocument);
      test.store.reset();

      expect(test.unsubscribeProfile).toHaveBeenCalledOnce();
      expect(test.unsubscribeHousehold).toHaveBeenCalledOnce();
      expect(test.store.state.getState()).toMatchObject({ household: null, loading: true });
    });
  });

  describe("сервер не відповідає", (): void => {
    beforeEach((): void => {
      vi.useFakeTimers();
      test.store.start("u1");
    });

    afterEach((): void => {
      vi.useRealTimers();
    });

    it.each([
      { name: "жодного знімка", notify: (): void => {} },
      {
        name: "профілю немає в кеші",
        notify: (): void => test.notifyProfile(null, { fromCache: true }),
      },
      {
        name: "домогосподарства немає в кеші",
        notify: (): void => {
          test.notifyProfile(profileDocument, { fromCache: true });
          test.notifyHousehold(null, { fromCache: true });
        },
      },
    ])("$name: через 10 с — помилка, а пізня відповідь її прибирає", ({ notify }): void => {
      notify();
      vi.advanceTimersByTime(9_999);
      expect(test.store.state.getState().loadError).toBeNull();

      vi.advanceTimersByTime(1);
      expect(test.store.state.getState().loadError).toBe("unknown");

      test.notifyProfile(profileDocument);
      test.notifyHousehold(householdDocument);
      expect(test.store.state.getState()).toMatchObject({
        household: { id: "h1" },
        loading: false,
        loadError: null,
      });
    });

    it("повторна спроба починає відлік знову", (): void => {
      vi.advanceTimersByTime(10_000);
      test.store.retry();
      expect(test.store.state.getState().loadError).toBeNull();

      vi.advanceTimersByTime(9_999);
      expect(test.store.state.getState().loadError).toBeNull();
      vi.advanceTimersByTime(1);
      expect(test.store.state.getState().loadError).toBe("unknown");
    });

    it("пізній профіль починає новий відлік для домогосподарства", (): void => {
      vi.advanceTimersByTime(10_000);
      test.notifyProfile(profileDocument);
      expect(test.store.state.getState().loadError).toBeNull();

      vi.advanceTimersByTime(10_000);
      expect(test.store.state.getState().loadError).toBe("unknown");
    });

    it.each([
      { name: "вихід", finish: (): void => test.store.reset() },
      { name: "відповідь сервера", finish: (): void => test.notifyProfile(null) },
      { name: "помилка підписки", finish: (): void => test.failProfile(denied) },
    ])("$name до спливання 10 с: помилка очікування потім не з'являється", ({ finish }): void => {
      finish();
      const finished = test.store.state.getState();

      vi.advanceTimersByTime(10_000);
      expect(test.store.state.getState()).toBe(finished);
    });
  });

  describe("помилки підписки на домогосподарство", (): void => {
    it("помилка прибирає мертву підписку, а новий знімок профілю підписується знову", (): void => {
      test.store.start("u1");
      test.notifyProfile(profileDocument);
      test.failHousehold(denied);

      expect(test.unsubscribeHousehold).toHaveBeenCalledOnce();
      expect(test.store.state.getState()).toMatchObject({ loading: false, loadError: "denied" });

      test.notifyProfile(profileDocument);
      expect(test.api.subscribeHousehold).toHaveBeenCalledTimes(2);
      test.notifyHousehold(householdDocument);
      expect(test.store.state.getState()).toMatchObject({
        household: { id: "h1" },
        loadError: null,
      });
    });

    it("поки batch не підтверджено, відмова сервера не показується: підписка повторюється після підтвердження", (): void => {
      test.store.start("u1");
      test.notifyProfile(profileDocument, { hasPendingWrites: true, fromCache: true });
      test.notifyHousehold(householdDocument, { hasPendingWrites: true, fromCache: true });
      test.failHousehold(denied);

      expect(test.store.state.getState()).toMatchObject({
        household: { id: "h1" },
        loadError: null,
      });

      test.notifyProfile(profileDocument);
      expect(test.api.subscribeHousehold).toHaveBeenCalledTimes(2);
      test.notifyHousehold(householdDocument);
      expect(test.store.state.getState()).toMatchObject({
        household: { id: "h1" },
        loading: false,
        loadError: null,
      });
    });

    it("якщо профіль підтверджено раніше за відмову, підписка повторюється одразу й лише раз", (): void => {
      test.store.start("u1");
      test.notifyProfile(profileDocument, { hasPendingWrites: true });
      test.notifyProfile(profileDocument);
      test.failHousehold(denied);

      expect(test.api.subscribeHousehold).toHaveBeenCalledTimes(2);
      expect(test.store.state.getState().loadError).toBeNull();

      test.failHousehold(denied);
      expect(test.store.state.getState().loadError).toBe("denied");
    });

    it("retry після помилки профілю підписується з нуля", (): void => {
      test.store.start("u1");
      test.failProfile(offline);
      expect(test.store.state.getState()).toMatchObject({ loading: false, loadError: "network" });

      test.store.retry();

      expect(test.unsubscribeProfile).toHaveBeenCalledOnce();
      expect(test.api.subscribeProfile).toHaveBeenCalledTimes(2);
      expect(test.store.state.getState()).toMatchObject({ loading: true, loadError: null });
    });
  });

  describe("створення", (): void => {
    it("не відправляє дубльований запит і показує створення до завершення api", async (): Promise<void> => {
      let finish: (() => void) | undefined;
      vi.mocked(test.api.createHouseholdBatch).mockImplementation(
        (): Promise<void> =>
          new Promise((resolve): void => {
            finish = resolve;
          }),
      );
      test.store.start("u1");
      test.notifyProfile(null);

      const first = test.store.createHousehold("Оля", "Наш дім");
      const second = test.store.createHousehold("Оля", "Наш дім");
      expect(test.store.state.getState().creating).toBe(true);
      expect(test.api.createHouseholdBatch).toHaveBeenCalledOnce();

      finish?.();
      await Promise.all([first, second]);

      expect(test.store.state.getState()).toMatchObject({ creating: false, createError: null });
    });

    it("помилка мережі зберігається як вид помилки", async (): Promise<void> => {
      vi.mocked(test.api.createHouseholdBatch).mockRejectedValue(offline);
      test.store.start("u1");

      await test.store.createHousehold("Оля", "Наш дім");

      expect(test.store.state.getState()).toMatchObject({
        creating: false,
        createError: "network",
      });
    });
  });

  describe("приєднання", (): void => {
    it("показує перевірку, а після batch — успіх", async (): Promise<void> => {
      vi.mocked(test.api.getInvite).mockResolvedValue(inviteDocument);
      test.store.start("u1");

      const joining = test.store.joinHousehold("Тарас", "ABCD2345");
      const repeated = test.store.joinHousehold("Тарас", "ABCD2345");
      expect(test.store.state.getState().joinStatus).toBe("checking");
      await Promise.all([joining, repeated]);

      expect(test.api.getInvite).toHaveBeenCalledOnce();
      expect(test.api.joinHouseholdBatch).toHaveBeenCalledWith("u1", "Тарас", "h1", "ABCD2345");
      expect(test.store.state.getState().joinStatus).toBe("success");
    });

    it.each([
      { name: "запрошення немає", invite: null, error: null, status: "notFound" },
      { name: "правила не пускають", invite: null, error: denied, status: "notFound" },
      { name: "немає з'єднання", invite: null, error: offline, status: "offline" },
      {
        name: "пошкоджене запрошення",
        invite: { householdId: 7 },
        error: null,
        status: "failed",
      },
    ])("$name → $status", async ({ invite, error, status }): Promise<void> => {
      if (error) {
        vi.mocked(test.api.getInvite).mockRejectedValue(error);
      } else {
        vi.mocked(test.api.getInvite).mockResolvedValue(invite);
      }
      test.store.start("u1");

      await test.store.joinHousehold("Тарас", "ABCD2345");

      expect(test.api.joinHouseholdBatch).not.toHaveBeenCalled();
      expect(test.store.state.getState().joinStatus).toBe(status);
    });

    it("після виходу під час запиту результат не записується", async (): Promise<void> => {
      let finish: ((raw: unknown) => void) | undefined;
      vi.mocked(test.api.getInvite).mockImplementation(
        (): Promise<unknown> =>
          new Promise((resolve): void => {
            finish = resolve;
          }),
      );
      test.store.start("u1");
      const joining = test.store.joinHousehold("Тарас", "ABCD2345");
      test.store.reset();

      finish?.(null);
      await joining;

      expect(test.store.state.getState().joinStatus).toBe("input");
    });
  });
});
