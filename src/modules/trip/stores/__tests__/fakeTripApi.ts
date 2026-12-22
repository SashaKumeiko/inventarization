import { vi, type Mock } from "vitest";
import type { RawDocuments } from "../../../../shared/types/rawDocuments.ts";
import type { TripApi } from "../../api/TripApi.ts";
import { TripMapper } from "../../mappers/TripMapper.ts";
import type { TripSource } from "../../types/tripSource.ts";
import { TripStore } from "../TripStore.ts";

// Тести stores і viewmodels не імпортують Timestamp напряму.
export {
  archivedTripListDocument,
  belongingItemDocument,
  stockItemDocument,
  tripEntryDocument,
  tripListDocument,
} from "../../mappers/__tests__/documents.ts";

type Listener = {
  onChange: (snapshot: RawDocuments) => void;
  onError: (error: unknown) => void;
};

/** Підміна підписки api: запам'ятовує останніх слухачів, щоб тест повідомляв знімки й помилки. */
function fakeSubscription(
  listeners: Partial<Record<TripSource, Listener>>,
  source: TripSource,
  unsubscribe: () => void,
): Mock<TripApi["subscribeLists"]> {
  return vi.fn<TripApi["subscribeLists"]>((_householdId, onChange, onError): (() => void) => {
    listeners[source] = { onChange, onError };
    return unsubscribe;
  });
}

/** Справжній store над підміненим api; тест сам повідомляє знімки й помилки підписок. */
export function createTestTripStore(): {
  store: TripStore;
  api: TripApiMocks;
  unsubscribe: Mock<() => void>;
  /** Знімок підписки: сирі документи за id; за замовчуванням — від сервера. */
  notify: (source: TripSource, documents: Record<string, unknown>, fromCache?: boolean) => void;
  fail: (source: TripSource) => void;
} {
  const listeners: Partial<Record<TripSource, Listener>> = {};
  const unsubscribe = vi.fn<() => void>();
  const api: TripApiMocks = {
    subscribeLists: fakeSubscription(listeners, "lists", unsubscribe),
    subscribeEntries: fakeSubscription(listeners, "entries", unsubscribe),
    subscribeItems: fakeSubscription(listeners, "items", unsubscribe),
    waitForPendingWrites: vi.fn<TripApi["waitForPendingWrites"]>().mockResolvedValue(undefined),
    newListId: vi.fn<TripApi["newListId"]>().mockReturnValue("new"),
    createList: vi.fn<TripApi["createList"]>().mockResolvedValue(undefined),
    copyList: vi.fn<TripApi["copyList"]>().mockResolvedValue(undefined),
    renameList: vi.fn<TripApi["renameList"]>().mockResolvedValue(undefined),
    archiveList: vi.fn<TripApi["archiveList"]>().mockResolvedValue(undefined),
    unarchiveList: vi.fn<TripApi["unarchiveList"]>().mockResolvedValue(undefined),
    deleteList: vi.fn<TripApi["deleteList"]>().mockResolvedValue(undefined),
    setEntries: vi.fn<TripApi["setEntries"]>().mockResolvedValue(undefined),
    updateEntry: vi.fn<TripApi["updateEntry"]>().mockResolvedValue(undefined),
    setEntriesStatus: vi.fn<TripApi["setEntriesStatus"]>().mockResolvedValue(undefined),
    deleteEntry: vi.fn<TripApi["deleteEntry"]>().mockResolvedValue(undefined),
  };
  return {
    store: new TripStore(api, new TripMapper()),
    api,
    unsubscribe,
    notify: (source, documents, fromCache = false): void =>
      listeners[source]?.onChange({
        documents: Object.entries(documents).map(([id, raw]): { id: string; raw: unknown } => ({
          id,
          raw,
        })),
        fromCache,
      }),
    fail: (source): void => listeners[source]?.onError({ code: "permission-denied" }),
  };
}

interface TripApiMocks {
  subscribeLists: Mock<TripApi["subscribeLists"]>;
  subscribeEntries: Mock<TripApi["subscribeEntries"]>;
  subscribeItems: Mock<TripApi["subscribeItems"]>;
  waitForPendingWrites: Mock<TripApi["waitForPendingWrites"]>;
  newListId: Mock<TripApi["newListId"]>;
  createList: Mock<TripApi["createList"]>;
  copyList: Mock<TripApi["copyList"]>;
  renameList: Mock<TripApi["renameList"]>;
  archiveList: Mock<TripApi["archiveList"]>;
  unarchiveList: Mock<TripApi["unarchiveList"]>;
  deleteList: Mock<TripApi["deleteList"]>;
  setEntries: Mock<TripApi["setEntries"]>;
  updateEntry: Mock<TripApi["updateEntry"]>;
  setEntriesStatus: Mock<TripApi["setEntriesStatus"]>;
  deleteEntry: Mock<TripApi["deleteEntry"]>;
}
