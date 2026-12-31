import { expect, vi, type Mock } from "vitest";
import type { RawDocuments } from "../../../../shared/types/rawDocuments.ts";
import type { CatalogApi } from "../../api/CatalogApi.ts";
import { CatalogMapper } from "../../mappers/CatalogMapper.ts";
import { CatalogRemovalService } from "../../services/CatalogRemovalService.ts";
import type { CatalogSource } from "../../types/catalogSource.ts";
import { CatalogStore } from "../CatalogStore.ts";

// Тести viewmodels мапперів не імпортують, а документи їм потрібні ті самі.
export {
  categoryChangesDocument,
  CUSTOM_CATEGORY_ID,
  CUSTOM_SECTION_ID,
  customCategoryDocument,
  customSectionDocument,
  sectionChangesDocument,
} from "../../mappers/__tests__/documents.ts";

type Subscribe = CatalogApi["subscribeSections"];

interface Listener {
  onChange: (snapshot: RawDocuments) => void;
  onError: (error: unknown) => void;
}

interface CatalogApiMocks {
  subscribeSections: Mock<Subscribe>;
  subscribeCategories: Mock<Subscribe>;
  subscribeItems: Mock<Subscribe>;
  waitForPendingWrites: Mock<CatalogApi["waitForPendingWrites"]>;
  createSection: Mock<CatalogApi["createSection"]>;
  mergeSection: Mock<CatalogApi["mergeSection"]>;
  updateSection: Mock<CatalogApi["updateSection"]>;
  createCategory: Mock<CatalogApi["createCategory"]>;
  mergeCategory: Mock<CatalogApi["mergeCategory"]>;
  updateCategory: Mock<CatalogApi["updateCategory"]>;
  removeCategory: Mock<CatalogApi["removeCategory"]>;
  setSectionOrders: Mock<CatalogApi["setSectionOrders"]>;
  setCategoryOrders: Mock<CatalogApi["setCategoryOrders"]>;
  deleteSection: Mock<CatalogApi["deleteSection"]>;
  deleteItem: Mock<CatalogApi["deleteItem"]>;
}

/** Справжній store над підміненим api; тест сам повідомляє знімки й помилки підписок. */
export function createTestCatalogStore(): {
  store: CatalogStore;
  api: CatalogApiMocks;
  unsubscribe: Mock<() => void>;
  /** Знімок підписки: сирі документи за id; за замовчуванням — від сервера. */
  notify: (source: CatalogSource, documents: Record<string, unknown>, fromCache?: boolean) => void;
  fail: (source: CatalogSource) => void;
  /** Остаточна відмова підписки: перша й друга — вже після повторної підписки. */
  failTwice: (source: CatalogSource) => Promise<void>;
  /** Відповідь сервера на підписки каталогу; без `items` позиції лишаються невідомими. */
  load: (
    sections?: Record<string, unknown>,
    categories?: Record<string, unknown>,
    items?: Record<string, unknown>,
  ) => void;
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
    subscribeItems: subscription("items"),
    waitForPendingWrites: vi.fn<CatalogApi["waitForPendingWrites"]>().mockResolvedValue(undefined),
    createSection: vi.fn<CatalogApi["createSection"]>().mockResolvedValue(undefined),
    mergeSection: vi.fn<CatalogApi["mergeSection"]>().mockResolvedValue(undefined),
    updateSection: vi.fn<CatalogApi["updateSection"]>().mockResolvedValue(undefined),
    createCategory: vi.fn<CatalogApi["createCategory"]>().mockResolvedValue(undefined),
    mergeCategory: vi.fn<CatalogApi["mergeCategory"]>().mockResolvedValue(undefined),
    updateCategory: vi.fn<CatalogApi["updateCategory"]>().mockResolvedValue(undefined),
    removeCategory: vi.fn<CatalogApi["removeCategory"]>().mockResolvedValue(undefined),
    setSectionOrders: vi.fn<CatalogApi["setSectionOrders"]>().mockResolvedValue(undefined),
    setCategoryOrders: vi.fn<CatalogApi["setCategoryOrders"]>().mockResolvedValue(undefined),
    deleteSection: vi.fn<CatalogApi["deleteSection"]>().mockResolvedValue(undefined),
    deleteItem: vi.fn<CatalogApi["deleteItem"]>().mockResolvedValue(undefined),
  };
  const subscribers: Record<CatalogSource, Mock<Subscribe>> = {
    sections: api.subscribeSections,
    categories: api.subscribeCategories,
    items: api.subscribeItems,
  };
  const notify = (
    source: CatalogSource,
    documents: Record<string, unknown>,
    fromCache = false,
  ): void =>
    listeners[source]?.onChange({
      documents: Object.entries(documents).map(([id, raw]): { id: string; raw: unknown } => ({
        id,
        raw,
      })),
      fromCache,
    });
  const fail = (source: CatalogSource): void =>
    listeners[source]?.onError({ code: "permission-denied" });
  return {
    store: new CatalogStore(api, new CatalogMapper(), new CatalogRemovalService(api)),
    api,
    unsubscribe,
    notify,
    fail,
    failTwice: async (source): Promise<void> => {
      const calls = subscribers[source].mock.calls.length;
      fail(source);
      await vi.waitFor((): void => {
        expect(subscribers[source]).toHaveBeenCalledTimes(calls + 1);
      });
      fail(source);
    },
    load: (sections = {}, categories = {}, items): void => {
      notify("sections", sections);
      notify("categories", categories);
      if (items) {
        notify("items", items);
      }
    },
  };
}
