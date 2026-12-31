import { vi, type Mock } from "vitest";
import type { RawDocuments } from "../../../../shared/types/rawDocuments.ts";
import type { StocksApi } from "../../api/StocksApi.ts";
import { StockMapper } from "../../mappers/StockMapper.ts";
import { StocksStore } from "../StocksStore.ts";

// Тести stores і viewmodels не імпортують Timestamp напряму.
export { belongingDocument, itemDocument } from "../../mappers/__tests__/documents.ts";

/** Справжній store над підміненим api; тест сам повідомляє знімки й помилки підписки. */
export function createTestStocksStore(): {
  store: StocksStore;
  add: Mock<StocksApi["add"]>;
  updateItem: Mock<StocksApi["updateItem"]>;
  deleteItem: Mock<StocksApi["deleteItem"]>;
  setStatus: Mock<StocksApi["setStatus"]>;
  subscribe: Mock<StocksApi["subscribe"]>;
  unsubscribe: Mock<() => void>;
  /** За замовчуванням сервер одразу підтверджує записи. */
  waitForPendingWrites: Mock<StocksApi["waitForPendingWrites"]>;
  /** Знімок підписки: сирі документи за id; за замовчуванням — від сервера. */
  notify: (documents: Record<string, unknown>, fromCache?: boolean) => void;
  fail: () => void;
} {
  let onChange: ((snapshot: RawDocuments) => void) | undefined;
  let onError: ((error: unknown) => void) | undefined;
  const unsubscribe = vi.fn<() => void>();
  const updateItem = vi.fn<StocksApi["updateItem"]>().mockResolvedValue(undefined);
  const deleteItem = vi.fn<StocksApi["deleteItem"]>().mockResolvedValue(undefined);
  const add = vi.fn<StocksApi["add"]>().mockResolvedValue(undefined);
  const setStatus = vi.fn<StocksApi["setStatus"]>().mockResolvedValue(undefined);
  const waitForPendingWrites = vi
    .fn<StocksApi["waitForPendingWrites"]>()
    .mockResolvedValue(undefined);
  const subscribe = vi.fn<StocksApi["subscribe"]>(
    (_householdId, change, error): Mock<() => void> => {
      onChange = change;
      onError = error;
      return unsubscribe;
    },
  );
  return {
    store: new StocksStore(
      { subscribe, add, setStatus, waitForPendingWrites, updateItem, deleteItem },
      new StockMapper(),
    ),
    add,
    updateItem,
    deleteItem,
    setStatus,
    subscribe,
    unsubscribe,
    waitForPendingWrites,
    notify: (documents, fromCache = false): void =>
      onChange?.({
        documents: Object.entries(documents).map(([id, raw]): { id: string; raw: unknown } => ({
          id,
          raw,
        })),
        fromCache,
      }),
    fail: (): void => onError?.({ code: "permission-denied" }),
  };
}
