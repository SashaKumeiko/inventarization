import { createStore, type StoreApi } from "zustand/vanilla";
import type { Item } from "../../../shared/entities/item.ts";
import { ItemsSubscription } from "../../../shared/store/ItemsSubscription.ts";
import type { ItemChanges } from "../../../shared/types/itemChanges.ts";
import type { Member } from "../../../shared/types/member.ts";
import type { Status } from "../../../shared/types/status.ts";
import type { StocksApi } from "../api/StocksApi.ts";
import { INITIAL_STOCKS_STATE, NO_FAILURES } from "../consts/initialStocksState.ts";
import type { StockMapper } from "../mappers/StockMapper.ts";
import type { NewStockItem } from "../types/newStockItem.ts";
import type { StockFailures, StocksState } from "../types/stocksState.ts";

type StocksStoreApi = Pick<
  StocksApi,
  "subscribe" | "waitForPendingWrites" | "add" | "setStatus" | "updateItem" | "deleteItem"
>;

/** Запаси всіх розділів поточного домогосподарства. */
export class StocksStore {
  readonly #store = createStore<StocksState>()((): StocksState => INITIAL_STOCKS_STATE);
  readonly state: Pick<StoreApi<StocksState>, "getState" | "subscribe"> = this.#store;
  private readonly subscription: ItemsSubscription<Item, ItemChanges, StocksState>;
  private readonly api: StocksStoreApi;
  private readonly mapper: StockMapper;

  constructor(api: StocksStoreApi, mapper: StockMapper) {
    this.api = api;
    this.mapper = mapper;
    this.subscription = new ItemsSubscription(this.#store, api, {
      initialState: INITIAL_STOCKS_STATE,
      decode: (id, raw): Item | null => mapper.toEntity(id, raw),
      // Позиції одного розділу в кеші ще не означають, що інший справді порожній.
      loadedBy: "server",
    });
  }

  readonly start = (member: Member): void => this.subscription.start(member);

  /** Повторна спроба після помилки завантаження. */
  readonly retry = (): void => this.subscription.retry();

  /** Повертає `true`, якщо сервер підтвердив запис. */
  readonly add = (item: Omit<NewStockItem, "updatedBy">): Promise<boolean> =>
    this.write(
      item.module,
      { rejectedName: null },
      { rejectedName: item.name },
      ({ householdId, uid }): Promise<void> =>
        this.api.add(householdId, this.mapper.toDto({ ...item, updatedBy: uid })),
    );

  /**
   * Відповіді сервера не чекаємо: новий статус приходить у підписку з локального кешу. Повідомлення
   * про відмову прибирає лише нова спроба з тією ж позицією: дотики до інших його не ховають.
   */
  readonly setStatus = (id: string, status: Status): void => {
    const item = this.find(id);
    if (!item) {
      return;
    }
    const resetQuantity = status === "urgent" && item.quantity !== null;
    void this.write(
      item.module,
      this.failures(item.module).rejectedStatusId === id ? { rejectedStatusId: null } : {},
      { rejectedStatusId: id },
      ({ householdId, uid }): Promise<void> =>
        this.api.setStatus(householdId, id, status, uid, resetQuantity),
    );
  };

  /** Пише лише змінені поля (ADR-009); після відмови підписка сама поверне дані сервера. */
  readonly updateItem = (id: string, changes: ItemChanges): void => {
    if (Object.keys(changes).length > 0) {
      this.edit(id, ({ householdId, uid }): Promise<void> =>
        this.api.updateItem(householdId, id, changes, uid),
      );
    }
  };

  readonly deleteItem = (id: string): void =>
    this.edit(id, ({ householdId }): Promise<void> => this.api.deleteItem(householdId, id));

  readonly reset = (): void => this.subscription.reset();

  private find(id: string): Item | undefined {
    return this.#store.getState().items.find((item): boolean => item.id === id);
  }

  private failures(section: string): StockFailures {
    return this.#store.getState().failures[section] ?? NO_FAILURES;
  }

  private report(section: string, changes: Partial<StockFailures>): void {
    this.#store.setState(({ failures }): Partial<StocksState> => ({
      failures: { ...failures, [section]: { ...this.failures(section), ...changes } },
    }));
  }

  private edit(id: string, action: (member: Member) => Promise<void>): void {
    const item = this.find(id);
    if (item) {
      void this.write(item.module, { editFailed: false }, { editFailed: true }, action);
    }
  }

  /** Запис у розділ: нова спроба прибирає попередню відмову (`cleared`), відмова лишає `failure`. */
  private write(
    section: string,
    cleared: Partial<StockFailures>,
    failure: Partial<StockFailures>,
    action: (member: Member) => Promise<void>,
  ): Promise<boolean> {
    this.report(section, cleared);
    return this.subscription.write(action, (): void => this.report(section, failure));
  }
}
