import { vi, type Mock } from "vitest";
import type { RawDocuments } from "../../../../shared/types/rawDocuments.ts";
import type { CatalogApi } from "../../api/CatalogApi.ts";
import { CatalogMapper } from "../../mappers/CatalogMapper.ts";
import type { CatalogSource } from "../../types/catalogSource.ts";
import { CatalogStore } from "../CatalogStore.ts";

type Subscribe = CatalogApi["subscribeSections"];

interface Listener {
  onChange: (snapshot: RawDocuments) => void;
  onError: (error: unknown) => void;
}

interface CatalogApiMocks {
  subscribeSections: Mock<Subscribe>;
  subscribeCategories: Mock<Subscribe>;
  waitForPendingWrites: Mock<CatalogApi["waitForPendingWrites"]>;
}

/** Справжній store над підміненим api; тест сам повідомляє знімки й помилки підписок. */
export function createTestCatalogStore(): {
  store: CatalogStore;
  api: CatalogApiMocks;
  unsubscribe: Mock<() => void>;
  /** Знімок підписки: сирі документи за id; за замовчуванням — від сервера. */
  notify: (source: CatalogSource, documents: Record<string, unknown>, fromCache?: boolean) => void;
  fail: (source: CatalogSource) => void;
} {
  const listeners: Partial<Record<CatalogSource, Listener>> = {};
  const unsubscribe = vi.fn<() => void>();
  const subscription = (source: CatalogSource): Mock<Subscribe> =>
    vi.fn<Subscribe>((_householdId, onChange, onError): (() => void) => {
      listeners[source] = { onChange, onError };
      return unsubscribe;
    });
  const api: CatalogApiMocks = {
    subscribeSections: subscription("sections"),
    subscribeCategories: subscription("categories"),
    waitForPendingWrites: vi.fn<CatalogApi["waitForPendingWrites"]>().mockResolvedValue(undefined),
  };
  return {
    store: new CatalogStore(api, new CatalogMapper()),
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
