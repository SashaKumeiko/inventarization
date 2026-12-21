import { createStore, type StoreApi } from "zustand/vanilla";
import { ItemsSubscription } from "../../store/ItemsSubscription.ts";
import type { ItemChanges } from "../../types/itemChanges.ts";
import type { Member } from "../../types/member.ts";
import type { Status } from "../../types/status.ts";
import type {
  InventoryApi,
  InventoryItem,
  InventoryMapper,
  InventoryState,
  NewInventoryItem,
} from "../types/inventory.ts";
import { createInitialInventoryState } from "../utils/createInitialInventoryState.ts";

/** Стан списку позицій поточного домогосподарства. */
export class InventoryStore<Item extends InventoryItem, Category extends string> {
  readonly #store = createStore<InventoryState<Item>>()((): InventoryState<Item> =>
    createInitialInventoryState<Item>(),
  );
  readonly state: Pick<StoreApi<InventoryState<Item>>, "getState" | "subscribe"> = this.#store;
  private readonly subscription: ItemsSubscription<Item, ItemChanges, InventoryState<Item>>;
  private readonly api: InventoryApi;
  private readonly mapper: InventoryMapper<Item, Category>;

  constructor(api: InventoryApi, mapper: InventoryMapper<Item, Category>) {
    this.api = api;
    this.mapper = mapper;
    this.subscription = new ItemsSubscription(this.#store, api, {
      initialState: createInitialInventoryState<Item>(),
      decode: (id, raw): Item | null => mapper.toEntity(id, raw),
    });
  }

  readonly start = (member: Member): void => this.subscription.start(member);

  /** Повторна спроба після помилки завантаження. */
  readonly retry = (): void => this.subscription.retry();

  /** Повертає `true`, якщо сервер підтвердив запис. */
  readonly add = (item: Omit<NewInventoryItem<Category>, "updatedBy">): Promise<boolean> =>
    this.subscription.add(item.name, (member): Promise<void> =>
      this.api.add(member.householdId, this.mapper.toDto({ ...item, updatedBy: member.uid })),
    );

  /**
   * Відповіді сервера не чекаємо: новий статус приходить у підписку з локального кешу. Повідомлення
   * про відмову прибирає лише нова спроба з тією ж позицією: дотики до інших його не ховають.
   */
  readonly setStatus = (id: string, status: Status): void => {
    const member = this.subscription.member;
    if (!member) {
      return;
    }
    if (this.#store.getState().rejectedStatusId === id) {
      this.#store.setState({ rejectedStatusId: null });
    }
    const item = this.#store.getState().items.find((known): boolean => known.id === id);
    const resetQuantity = status === "urgent" && item?.quantity != null;
    this.api
      .setStatus(member.householdId, id, status, member.uid, ...(resetQuantity ? [true] : []))
      .catch((error: unknown): void => {
        console.error(error);
        if (this.subscription.member === member) {
          this.#store.setState({ rejectedStatusId: id });
        }
      });
  };

  readonly updateItem = (id: string, changes: ItemChanges): void =>
    this.subscription.updateItem(id, changes);

  readonly deleteItem = (id: string): void => this.subscription.deleteItem(id);

  readonly reset = (): void => this.subscription.reset();
}
