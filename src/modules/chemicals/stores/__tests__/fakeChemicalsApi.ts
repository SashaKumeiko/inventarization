import { vi, type Mock } from "vitest";
import type { RawDocuments } from "../../../../shared/types/rawDocuments.ts";
import type { ChemicalsApi } from "../../api/ChemicalsApi.ts";
import { ChemicalMapper } from "../../mappers/ChemicalMapper.ts";
import { ChemicalsStore } from "../ChemicalsStore.ts";

// Тести stores і viewmodels не імпортують Timestamp напряму.
export { itemDocument } from "../../mappers/__tests__/documents.ts";

/** Справжній store над підміненим api; тест сам повідомляє знімки й помилки підписки. */
export function createTestChemicalsStore(): {
  store: ChemicalsStore;
  add: Mock<ChemicalsApi["add"]>;
  updateItem: Mock<ChemicalsApi["updateItem"]>;
  deleteItem: Mock<ChemicalsApi["deleteItem"]>;
  setStatus: Mock<ChemicalsApi["setStatus"]>;
  subscribe: Mock<ChemicalsApi["subscribe"]>;
  unsubscribe: Mock<() => void>;
  /** За замовчуванням сервер одразу підтверджує записи. */
  waitForPendingWrites: Mock<ChemicalsApi["waitForPendingWrites"]>;
  /** Знімок підписки: сирі документи за id; за замовчуванням — від сервера. */
  notify: (documents: Record<string, unknown>, fromCache?: boolean) => void;
  fail: () => void;
} {
  let onChange: ((snapshot: RawDocuments) => void) | undefined;
  let onError: ((error: unknown) => void) | undefined;
  const unsubscribe = vi.fn<() => void>();
  const updateItem = vi.fn<ChemicalsApi["updateItem"]>().mockResolvedValue(undefined);
  const deleteItem = vi.fn<ChemicalsApi["deleteItem"]>().mockResolvedValue(undefined);
  const add = vi.fn<ChemicalsApi["add"]>().mockResolvedValue(undefined);
  const setStatus = vi.fn<ChemicalsApi["setStatus"]>().mockResolvedValue(undefined);
  const waitForPendingWrites = vi
    .fn<ChemicalsApi["waitForPendingWrites"]>()
    .mockResolvedValue(undefined);
  const subscribe = vi.fn<ChemicalsApi["subscribe"]>(
    (_householdId, change, error): Mock<() => void> => {
      onChange = change;
      onError = error;
      return unsubscribe;
    },
  );
  return {
    store: new ChemicalsStore(
      { subscribe, add, setStatus, waitForPendingWrites, updateItem, deleteItem },
      new ChemicalMapper(),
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
