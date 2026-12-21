import { vi, type Mock } from "vitest";
import type { RawDocuments } from "../../../../shared/types/rawDocuments.ts";
import type { ShoppingApi } from "../../api/ShoppingApi.ts";
import { ShoppingMapper } from "../../mappers/ShoppingMapper.ts";
import { ShoppingStore } from "../ShoppingStore.ts";

// Тести stores і viewmodels не імпортують Timestamp напряму.
export { itemDocument } from "../../mappers/__tests__/documents.ts";

/** Справжній store над підміненим api; тест сам повідомляє знімки й помилки підписки. */
export function createTestShoppingStore(): {
  store: ShoppingStore;
  subscribe: Mock<ShoppingApi["subscribe"]>;
  unsubscribe: Mock<() => void>;
  /** За замовчуванням сервер одразу підтверджує записи. */
  waitForPendingWrites: Mock<ShoppingApi["waitForPendingWrites"]>;
  updateItem: Mock<ShoppingApi["updateItem"]>;
  deleteItem: Mock<ShoppingApi["deleteItem"]>;
  setInCart: Mock<ShoppingApi["setInCart"]>;
  finishShopping: Mock<ShoppingApi["finishShopping"]>;
  /** Знімок підписки: сирі документи за id; за замовчуванням — від сервера. */
  notify: (documents: Record<string, unknown>, fromCache?: boolean) => void;
  fail: () => void;
} {
  let onChange: ((snapshot: RawDocuments) => void) | undefined;
  let onError: ((error: unknown) => void) | undefined;
  const unsubscribe = vi.fn<() => void>();
  const waitForPendingWrites = vi
    .fn<ShoppingApi["waitForPendingWrites"]>()
    .mockResolvedValue(undefined);
  const updateItem = vi.fn<ShoppingApi["updateItem"]>().mockResolvedValue(undefined);
  const deleteItem = vi.fn<ShoppingApi["deleteItem"]>().mockResolvedValue(undefined);
  const setInCart = vi.fn<ShoppingApi["setInCart"]>().mockResolvedValue(undefined);
  const finishShopping = vi.fn<ShoppingApi["finishShopping"]>().mockResolvedValue(undefined);
  const subscribe = vi.fn<ShoppingApi["subscribe"]>(
    (_householdId, change, error): Mock<() => void> => {
      onChange = change;
      onError = error;
      return unsubscribe;
    },
  );
  return {
    store: new ShoppingStore(
      { subscribe, waitForPendingWrites, setInCart, finishShopping, updateItem, deleteItem },
      new ShoppingMapper(),
    ),
    subscribe,
    unsubscribe,
    waitForPendingWrites,
    updateItem,
    deleteItem,
    setInCart,
    finishShopping,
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
