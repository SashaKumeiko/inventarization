import { vi, type Mock } from "vitest";
import type { RawDocuments } from "../../../../shared/types/rawDocuments.ts";
import type { BelongingsApi } from "../../api/BelongingsApi.ts";
import { BelongingMapper } from "../../mappers/BelongingMapper.ts";
import { BelongingsStore } from "../BelongingsStore.ts";

// Тести stores і viewmodels не імпортують Timestamp напряму.
export { belongingDocument, stockDocument } from "../../mappers/__tests__/documents.ts";

/** Справжній store над підміненим api; тест сам повідомляє знімки й помилки підписки. */
export function createTestBelongingsStore(): {
  store: BelongingsStore;
  add: Mock<BelongingsApi["add"]>;
  updateItem: Mock<BelongingsApi["updateItem"]>;
  deleteItem: Mock<BelongingsApi["deleteItem"]>;
  subscribe: Mock<BelongingsApi["subscribe"]>;
  unsubscribe: Mock<() => void>;
  /** За замовчуванням сервер одразу підтверджує записи. */
  waitForPendingWrites: Mock<BelongingsApi["waitForPendingWrites"]>;
  /** Знімок підписки: сирі документи за id; за замовчуванням — від сервера. */
  notify: (documents: Record<string, unknown>, fromCache?: boolean) => void;
  fail: () => void;
} {
  let onChange: ((snapshot: RawDocuments) => void) | undefined;
  let onError: ((error: unknown) => void) | undefined;
  const unsubscribe = vi.fn<() => void>();
  const add = vi.fn<BelongingsApi["add"]>().mockResolvedValue(undefined);
  const updateItem = vi.fn<BelongingsApi["updateItem"]>().mockResolvedValue(undefined);
  const deleteItem = vi.fn<BelongingsApi["deleteItem"]>().mockResolvedValue(undefined);
  const waitForPendingWrites = vi
    .fn<BelongingsApi["waitForPendingWrites"]>()
    .mockResolvedValue(undefined);
  const subscribe = vi.fn<BelongingsApi["subscribe"]>(
    (_householdId, change, error): Mock<() => void> => {
      onChange = change;
      onError = error;
      return unsubscribe;
    },
  );
  return {
    store: new BelongingsStore(
      { subscribe, waitForPendingWrites, add, updateItem, deleteItem },
      new BelongingMapper(),
    ),
    add,
    updateItem,
    deleteItem,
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
