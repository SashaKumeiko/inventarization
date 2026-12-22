import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  archivedTripListDocument,
  belongingItemDocument,
  createTestTripStore,
  stockItemDocument,
  tripEntryDocument,
  tripListDocument,
} from "./fakeTripApi.ts";

const member = { householdId: "h1", uid: "u1" };
const noop = (): void => {};

/** `count` архівних списків a0…; a0 — найстаріший. */
function archivedLists(count: number): Record<string, unknown> {
  return Object.fromEntries(
    Array.from({ length: count }, (_, index): [string, unknown] => [
      `a${index}`,
      archivedTripListDocument(`2026-11-${String(index + 1).padStart(2, "0")}T00:00:00Z`),
    ]),
  );
}

function activeLists(count: number): Record<string, unknown> {
  return Object.fromEntries(
    Array.from({ length: count }, (_, index): [string, unknown] => [
      `l${index + 1}`,
      tripListDocument,
    ]),
  );
}

describe("TripStore", (): void => {
  let test: ReturnType<typeof createTestTripStore>;

  /** Знімки всіх трьох підписок від сервера. */
  function load(
    lists: Record<string, unknown>,
    entries: Record<string, unknown> = {},
    items: Record<string, unknown> = { i1: stockItemDocument, b1: belongingItemDocument },
  ): void {
    test.notify("lists", lists);
    test.notify("entries", entries);
    test.notify("items", items);
  }

  beforeEach((): void => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation((): void => {});
    test = createTestTripStore();
    test.store.start(member);
  });

  afterEach((): void => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe("завантаження", (): void => {
    it("підписується на списки, записи й позиції домогосподарства; завантажено після всіх трьох", (): void => {
      expect(test.api.subscribeLists.mock.calls[0]?.[0]).toBe("h1");
      expect(test.api.subscribeEntries.mock.calls[0]?.[0]).toBe("h1");
      expect(test.api.subscribeItems.mock.calls[0]?.[0]).toBe("h1");

      test.notify("lists", { l1: tripListDocument });
      test.notify("items", { i1: stockItemDocument });
      expect(test.store.state.getState().loading).toBe(true);

      test.notify("entries", { l1_i1: tripEntryDocument("l1", "i1") });
      expect(test.store.state.getState()).toMatchObject({
        lists: [{ id: "l1", name: "Море", archivedAt: null }],
        items: [{ id: "i1", name: "Пластир", status: "urgent" }],
        entries: [{ id: "l1_i1", listId: "l1", itemId: "i1", status: "toTake", quantity: 1 }],
        loading: false,
      });
    });

    it("одна позиція має свій статус і кількість у кожному списку", (): void => {
      load(
        { l1: tripListDocument, l2: tripListDocument },
        {
          l1_b1: tripEntryDocument("l1", "b1", { status: "packed", quantity: 4 }),
          l2_b1: tripEntryDocument("l2", "b1", { quantity: 2 }),
        },
      );

      expect(test.store.state.getState().entries).toMatchObject([
        { listId: "l1", itemId: "b1", status: "packed", quantity: 4 },
        { listId: "l2", itemId: "b1", status: "toTake", quantity: 2 },
      ]);
    });

    it("записи без позиції чи списку й пошкоджені документи не потрапляють у стан", (): void => {
      load(
        { l1: tripListDocument, bad: { ...tripListDocument, name: 1 } },
        {
          l1_i1: tripEntryDocument("l1", "i1"),
          l1_gone: tripEntryDocument("l1", "gone"),
          l9_i1: tripEntryDocument("l9", "i1"),
          l1_b1: tripEntryDocument("l1", "b1", { quantity: 0 }),
        },
        { i1: stockItemDocument, b1: belongingItemDocument, x: { name: 1 } },
      );

      const state = test.store.state.getState();
      expect(state.lists.map(({ id }): string => id)).toEqual(["l1"]);
      expect(state.items.map(({ id }): string => id)).toEqual(["i1", "b1"]);
      expect(state.entries.map(({ id }): string => id)).toEqual(["l1_i1"]);
    });

    it("позиція зникла — її записи зникають зі стану; повернулася — повертаються", (): void => {
      load({ l1: tripListDocument }, { l1_i1: tripEntryDocument("l1", "i1") });

      test.notify("items", { b1: belongingItemDocument });
      expect(test.store.state.getState().entries).toEqual([]);

      test.notify("items", { i1: stockItemDocument });
      expect(test.store.state.getState().entries).toHaveLength(1);
    });

    it("порожній кеш — ще не порожні дані, а порожня відповідь сервера — вже так", (): void => {
      test.notify("lists", {}, true);
      expect(test.store.state.getState()).toMatchObject({ loading: true, awaitingServer: true });

      load({}, {}, {});
      expect(test.store.state.getState()).toMatchObject({
        lists: [],
        loading: false,
        awaitingServer: false,
      });
    });

    it("сервер мовчить 10 с — помилка, а пізня відповідь її прибирає", (): void => {
      vi.advanceTimersByTime(9_999);
      expect(test.store.state.getState().loadFailed).toBe(false);
      vi.advanceTimersByTime(1);
      expect(test.store.state.getState().loadFailed).toBe(true);

      load({ l1: tripListDocument });
      expect(test.store.state.getState()).toMatchObject({ loading: false, loadFailed: false });
    });

    it("після першої відмови чекає підтвердження записів і підписується знову; друга — помилка", async (): Promise<void> => {
      test.fail("entries");
      await vi.waitFor((): void => {
        expect(test.api.subscribeEntries).toHaveBeenCalledTimes(2);
      });
      expect(test.api.waitForPendingWrites).toHaveBeenCalledTimes(1);
      expect(test.api.subscribeLists).toHaveBeenCalledTimes(1);
      expect(test.store.state.getState().loadFailed).toBe(false);

      test.fail("entries");
      expect(test.store.state.getState().loadFailed).toBe(true);

      test.store.retry();
      expect(test.api.subscribeLists).toHaveBeenCalledTimes(2);
      expect(test.store.state.getState()).toMatchObject({ loading: true, loadFailed: false });
    });

    it("reset відписується від усіх підписок, очищає стан, а дії без учасника нічого не пишуть", (): void => {
      load({ l1: tripListDocument }, { l1_i1: tripEntryDocument("l1", "i1") });

      test.store.reset();

      expect(test.unsubscribe).toHaveBeenCalledTimes(3);
      expect(test.store.state.getState()).toMatchObject({
        lists: [],
        entries: [],
        items: [],
        loading: true,
      });
      expect(test.store.createList("Море")).toBeNull();
      expect(test.store.deleteList("l1")).toBe(false);
      expect(test.api.createList).not.toHaveBeenCalled();
      expect(test.api.deleteList).not.toHaveBeenCalled();
    });
  });

  describe("списки", (): void => {
    it("створює активний список з обрізаною назвою й одразу повертає його id", (): void => {
      load({});

      expect(test.store.createList("  Море  ")).toBe("new");
      expect(test.api.newListId).toHaveBeenCalledWith("h1");
      expect(test.api.createList).toHaveBeenCalledWith("h1", "new", {
        name: "Море",
        archivedAt: null,
        updatedBy: "u1",
      });
    });

    it("назва — від 1 до 40 символів", (): void => {
      load({});

      expect(test.store.createList("   ")).toBeNull();
      expect(test.store.createList("м".repeat(41))).toBeNull();
      expect(test.store.createList("м".repeat(40))).toBe("new");
      expect(test.store.createList("🧳".repeat(40))).toBe("new");
      expect(test.api.createList).toHaveBeenCalledTimes(2);
    });

    it("одинадцятий активний список не створюється; архівні не рахуються", (): void => {
      load({ ...activeLists(9), ...archivedLists(5) });
      expect(test.store.createList("Десятий")).toBe("new");

      load({ ...activeLists(10), ...archivedLists(5) });
      expect(test.store.createList("Одинадцятий")).toBeNull();
      expect(test.api.createList).toHaveBeenCalledTimes(1);
    });

    it("перейменовує лише активний список і лише на припустиму назву", (): void => {
      load({ l1: tripListDocument, ...archivedLists(1) });

      expect(test.store.renameList("l1", " Гори ")).toBe(true);
      expect(test.api.renameList).toHaveBeenCalledWith("h1", "l1", "Гори", "u1");

      expect(test.store.renameList("a0", "Ліс")).toBe(false);
      expect(test.store.renameList("l1", "")).toBe(false);
      expect(test.store.renameList("missing", "Ліс")).toBe(false);
      expect(test.api.renameList).toHaveBeenCalledTimes(1);
    });

    it("архівує лише зібраний список: є позиції, і всі «у валізі»", (): void => {
      load(
        { l1: tripListDocument, l2: tripListDocument, l3: tripListDocument },
        {
          l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }),
          l1_b1: tripEntryDocument("l1", "b1", { status: "packed" }),
          l2_i1: tripEntryDocument("l2", "i1", { status: "packed" }),
          l2_b1: tripEntryDocument("l2", "b1"),
        },
      );

      expect(test.store.archiveList("l2")).toBe(false);
      expect(test.store.archiveList("l3")).toBe(false);
      expect(test.store.archiveList("l1")).toBe(true);
      expect(test.api.archiveList).toHaveBeenCalledTimes(1);
      expect(test.api.archiveList).toHaveBeenCalledWith("h1", "l1", "u1", null);
    });

    it("архівний список не архівується вдруге", (): void => {
      load(archivedLists(1), { a0_i1: tripEntryDocument("a0", "i1", { status: "packed" }) });

      expect(test.store.archiveList("a0")).toBe(false);
      expect(test.api.archiveList).not.toHaveBeenCalled();
    });

    it("двадцять перший архівний — лише разом з видаленням вибраного архівного і всіх його записів", (): void => {
      load(
        { l1: tripListDocument, l2: tripListDocument, ...archivedLists(20) },
        {
          l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }),
          a0_i1: tripEntryDocument("a0", "i1"),
          a0_gone: tripEntryDocument("a0", "gone"),
          a0_b1: { broken: true },
          a1_i1: tripEntryDocument("a1", "i1"),
        },
      );

      expect(test.store.archiveList("l1")).toBe(false);
      expect(test.store.archiveList("l1", "l2")).toBe(false);
      expect(test.store.archiveList("l1", "missing")).toBe(false);
      expect(test.api.archiveList).not.toHaveBeenCalled();

      expect(test.store.archiveList("l1", "a0")).toBe(true);
      expect(test.api.archiveList).toHaveBeenCalledWith("h1", "l1", "u1", {
        listId: "a0",
        entryIds: ["a0_i1", "a0_gone", "a0_b1"],
      });
    });

    it("із заміною, коли архів не повний, просто архівує й нічого не видаляє", (): void => {
      load(
        { l1: tripListDocument, ...archivedLists(3) },
        {
          l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }),
        },
      );

      expect(test.store.archiveList("l1", "a0")).toBe(true);
      expect(test.api.archiveList).toHaveBeenCalledWith("h1", "l1", "u1", null);
    });

    it("поки записи не прийшли, список не видаляється, а архів не замінюється", (): void => {
      test.notify("lists", { l1: tripListDocument, ...archivedLists(20) });
      test.notify("items", { i1: stockItemDocument });

      expect(test.store.deleteList("l1")).toBe(false);
      expect(test.store.archiveList("l1", "a0")).toBe(false);
      expect(test.api.deleteList).not.toHaveBeenCalled();
      expect(test.api.archiveList).not.toHaveBeenCalled();
    });

    it("розархівовує, лише коли активних менше 10", (): void => {
      load({ ...activeLists(9), ...archivedLists(2) });
      expect(test.store.unarchiveList("a0")).toBe(true);
      expect(test.api.unarchiveList).toHaveBeenCalledWith("h1", "a0", "u1");
      expect(test.store.unarchiveList("l1")).toBe(false);

      load({ ...activeLists(10), ...archivedLists(2) });
      expect(test.store.unarchiveList("a1")).toBe(false);
      expect(test.api.unarchiveList).toHaveBeenCalledTimes(1);
    });

    it("видаляє список разом з усіма його записами, зокрема пошкодженими й без позиції", (): void => {
      load(
        { l1: tripListDocument, l11: tripListDocument },
        {
          l1_i1: tripEntryDocument("l1", "i1"),
          l1_gone: tripEntryDocument("l1", "gone"),
          l1_b1: { broken: true },
          l11_i1: tripEntryDocument("l11", "i1"),
        },
      );

      expect(test.store.deleteList("l1")).toBe(true);
      expect(test.api.deleteList).toHaveBeenCalledWith("h1", {
        listId: "l1",
        entryIds: ["l1_i1", "l1_gone", "l1_b1"],
      });
      expect(test.store.deleteList("missing")).toBe(false);
    });

    it("архівний список теж видаляється", (): void => {
      load(archivedLists(1));

      expect(test.store.deleteList("a0")).toBe(true);
      expect(test.api.deleteList).toHaveBeenCalledWith("h1", { listId: "a0", entryIds: [] });
    });
  });

  describe("позиції списків", (): void => {
    beforeEach((): void => {
      load(
        { l1: tripListDocument, l2: tripListDocument, ...archivedLists(1) },
        {
          l1_i1: tripEntryDocument("l1", "i1", { status: "packed", quantity: 2 }),
          l1_b1: tripEntryDocument("l1", "b1", { status: "packed" }),
          l2_i1: tripEntryDocument("l2", "i1", { status: "packed" }),
          a0_i1: tripEntryDocument("a0", "i1", { status: "packed" }),
        },
      );
    });

    it("додає позицію в кілька активних списків одним записом зі статусом «взяти»", (): void => {
      expect(test.store.addToLists("b1", ["l1", "l2", "l2"], 3)).toBe(true);
      expect(test.api.setEntries).toHaveBeenCalledWith("h1", [
        { listId: "l1", itemId: "b1", status: "toTake", quantity: 3, updatedBy: "u1" },
        { listId: "l2", itemId: "b1", status: "toTake", quantity: 3, updatedBy: "u1" },
      ]);
    });

    it("не додає в архівний чи невідомий список, невідому позицію чи з неприпустимою кількістю", (): void => {
      expect(test.store.addToLists("b1", ["l1", "a0"], 1)).toBe(false);
      expect(test.store.addToLists("b1", ["missing"], 1)).toBe(false);
      expect(test.store.addToLists("gone", ["l1"], 1)).toBe(false);
      expect(test.store.addToLists("b1", [], 1)).toBe(false);
      expect(test.store.addToLists("b1", ["l1"], 0)).toBe(false);
      expect(test.store.addToLists("b1", ["l1"], 1.5)).toBe(false);
      expect(test.api.setEntries).not.toHaveBeenCalled();
    });

    it("змінює статус і кількість лише в одному списку", (): void => {
      expect(test.store.setEntryStatus("l1", "i1", "toTake")).toBe(true);
      expect(test.api.updateEntry).toHaveBeenCalledWith("h1", "l1_i1", { status: "toTake" }, "u1");

      expect(test.store.setEntryQuantity("l2", "i1", 4)).toBe(true);
      expect(test.api.updateEntry).toHaveBeenLastCalledWith("h1", "l2_i1", { quantity: 4 }, "u1");
    });

    it("кількість — ціле від 1; позиції не в списку не змінюються", (): void => {
      expect(test.store.setEntryQuantity("l1", "i1", 0)).toBe(false);
      expect(test.store.setEntryQuantity("l1", "i1", 2.5)).toBe(false);
      expect(test.store.setEntryStatus("l2", "b1", "packed")).toBe(false);
      expect(test.store.removeEntry("l2", "b1")).toBe(false);
      expect(test.api.updateEntry).not.toHaveBeenCalled();
      expect(test.api.deleteEntry).not.toHaveBeenCalled();
    });

    it("прибирає позицію зі списку", (): void => {
      expect(test.store.removeEntry("l1", "b1")).toBe(true);
      expect(test.api.deleteEntry).toHaveBeenCalledWith("h1", "l1_b1");
    });

    it("в архівному списку нічого не змінюється", (): void => {
      expect(test.store.setEntryStatus("a0", "i1", "toTake")).toBe(false);
      expect(test.store.setEntryQuantity("a0", "i1", 2)).toBe(false);
      expect(test.store.removeEntry("a0", "i1")).toBe(false);
      expect(test.store.clearPacked("a0")).toBe(false);
      expect(test.api.updateEntry).not.toHaveBeenCalled();
      expect(test.api.deleteEntry).not.toHaveBeenCalled();
      expect(test.api.setEntriesStatus).not.toHaveBeenCalled();
    });

    it("«Очистити» знімає «у валізі» лише в одному списку одним записом", (): void => {
      expect(test.store.clearPacked("l1")).toBe(true);
      expect(test.api.setEntriesStatus).toHaveBeenCalledWith(
        "h1",
        ["l1_i1", "l1_b1"],
        "toTake",
        "u1",
      );
    });

    it("«Очистити» без відміток нічого не пише", (): void => {
      test.notify("entries", { l1_i1: tripEntryDocument("l1", "i1") });

      expect(test.store.clearPacked("l1")).toBe(true);
      expect(test.store.clearPacked("missing")).toBe(false);
      expect(test.api.setEntriesStatus).not.toHaveBeenCalled();
    });

    it("копіює архівний список у новий активний зі статусом toTake і тими самими кількостями", (): void => {
      test.notify("entries", {
        a0_i1: tripEntryDocument("a0", "i1", { status: "packed", quantity: 3 }),
        a0_b1: tripEntryDocument("a0", "b1", { status: "toTake", quantity: 2 }),
        a0_gone: tripEntryDocument("a0", "gone", { status: "packed", quantity: 1 }),
      });

      expect(test.store.copyList("a0", "  Нова копія  ")).toBe("new");
      expect(test.api.copyList).toHaveBeenCalledWith(
        "h1",
        "new",
        { name: "Нова копія", archivedAt: null, updatedBy: "u1" },
        [
          { listId: "new", itemId: "i1", status: "toTake", quantity: 3, updatedBy: "u1" },
          { listId: "new", itemId: "b1", status: "toTake", quantity: 2, updatedBy: "u1" },
        ],
      );
      expect(test.store.copyList("missing", "Копія")).toBeNull();
      expect(test.store.copyList("a0", "  ")).toBeNull();
    });

    it("відмова сервера — writeFailed; наступна зміна його знімає", async (): Promise<void> => {
      test.api.deleteEntry.mockRejectedValueOnce(new Error("permission-denied"));

      test.store.removeEntry("l1", "b1");
      await vi.waitFor((): void => {
        expect(test.store.state.getState().writeFailed).toBe(true);
      });

      test.store.setEntryStatus("l1", "i1", "toTake");
      expect(test.store.state.getState().writeFailed).toBe(false);
    });

    it("відмова після виходу не ставить writeFailed новому стану", async (): Promise<void> => {
      let reject: (error: unknown) => void = noop;
      test.api.deleteEntry.mockReturnValueOnce(
        new Promise<void>((_, onRejected): void => {
          reject = onRejected;
        }),
      );
      test.store.removeEntry("l1", "b1");
      test.store.reset();

      reject(new Error("permission-denied"));
      await Promise.resolve();
      await Promise.resolve();
      expect(test.store.state.getState().writeFailed).toBe(false);
    });
  });
});
