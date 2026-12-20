import type { ItemChanges } from "../../types/itemChanges.ts";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { InventoryApi, InventoryItem, InventoryMapper } from "../types/inventory.ts";
import type { RawItems } from "../../types/rawItems.ts";
import { PRIORITY_NECESSARY } from "../../consts/priority.ts";
import type { Priority } from "../../types/priority.ts";
import type { Status } from "../../types/status.ts";

/** Скільки чекати першої відповіді, перш ніж замість лоадера показати помилку. */
const SERVER_ANSWER_TIMEOUT_MS = 10_000;

export interface InventoryState<Item extends InventoryItem> {
  items: readonly Item[];
  /** Позиції ще не відомі. Разом із `loadFailed` — сервер не відповів вчасно. */
  loading: boolean;
  /** Офлайн-кеш порожній: чи є позиції, знає лише сервер. */
  awaitingServer: boolean;
  loadFailed: boolean;
  /** Назва останньої позиції, яку сервер відмовився зберегти. */
  rejectedName: string | null;
  /** Позиція, статус якої сервер відмовився змінити. */
  rejectedStatusId: string | null;
  editFailed: boolean;
}

/** Чиї позиції показуємо і хто їх змінює. */
interface Member {
  householdId: string;
  uid: string;
}

function createInitialState<Item extends InventoryItem>(): InventoryState<Item> {
  return {
    items: [],
    loading: true,
    awaitingServer: false,
    loadFailed: false,
    rejectedName: null,
    rejectedStatusId: null,
    editFailed: false,
  };
}

/** Стан списку позицій поточного домогосподарства. */
export class InventoryStore<Item extends InventoryItem, Category extends string> {
  readonly #store = createStore<InventoryState<Item>>()((): InventoryState<Item> =>
    createInitialState<Item>(),
  );
  readonly state: Pick<StoreApi<InventoryState<Item>>, "getState" | "subscribe"> = this.#store;
  #member: Member | null = null;
  #unsubscribe: (() => void) | null = null;
  #answerTimer: ReturnType<typeof setTimeout> | undefined;
  /** Номер запуску: `reset` його змінює, тож очікування зі старого запуску нічого не робить. */
  #run = 0;
  private readonly api: InventoryApi;
  private readonly mapper: InventoryMapper<Item, Category>;

  constructor(api: InventoryApi, mapper: InventoryMapper<Item, Category>) {
    this.api = api;
    this.mapper = mapper;
  }

  readonly start = (member: Member): void => {
    this.reset();
    this.#member = member;
    this.#answerTimer = setTimeout((): void => {
      if (this.#store.getState().loading) {
        this.#store.setState({ loadFailed: true });
      }
    }, SERVER_ANSWER_TIMEOUT_MS);
    this.subscribe(member.householdId, (): void => void this.resubscribe(member.householdId));
  };

  /** Повторна спроба після помилки завантаження. */
  readonly retry = (): void => {
    if (this.#member) {
      this.start(this.#member);
    }
  };

  /** Нова позиція — зі статусом «є» за замовчуванням (Q-22). Повертає `true`, якщо сервер підтвердив запис. */
  readonly add = async (
    name: string,
    category: Category,
    status: Status = "ok",
    priority: Priority = PRIORITY_NECESSARY,
    quantity: number | null = null,
  ): Promise<boolean> => {
    const member = this.#member;
    if (!member) {
      return false;
    }
    this.#store.setState({ rejectedName: null });
    const item = this.mapper.toDto({
      name,
      category,
      status,
      priority,
      quantity,
      updatedBy: member.uid,
    });
    try {
      await this.api.add(member.householdId, item);
      return true;
    } catch (error: unknown) {
      console.error(error);
      if (this.#member === member) {
        this.#store.setState({ rejectedName: name });
      }
      return false;
    }
  };

  /**
   * Відповіді сервера не чекаємо: новий статус приходить у підписку з локального кешу. Повідомлення
   * про відмову прибирає лише нова спроба з тією ж позицією: дотики до інших його не ховають.
   */
  readonly setStatus = (id: string, status: Status): void => {
    const member = this.#member;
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
        if (this.#member === member) {
          this.#store.setState({ rejectedStatusId: id });
        }
      });
  };

  readonly updateItem = (id: string, changes: ItemChanges): void => {
    const member = this.#member;
    if (!member || Object.keys(changes).length === 0) {
      return;
    }
    this.#store.setState({ editFailed: false });
    this.api.updateItem(member.householdId, id, changes, member.uid).catch((): void => {
      if (this.#member === member) {
        this.#store.setState({ editFailed: true });
      }
    });
  };

  readonly deleteItem = (id: string): void => {
    const member = this.#member;
    if (!member) {
      return;
    }
    this.#store.setState({ editFailed: false });
    this.api.deleteItem(member.householdId, id).catch((): void => {
      if (this.#member === member) {
        this.#store.setState({ editFailed: true });
      }
    });
  };

  readonly reset = (): void => {
    this.#unsubscribe?.();
    this.#unsubscribe = null;
    clearTimeout(this.#answerTimer);
    this.#run += 1;
    this.#member = null;
    this.#store.setState(createInitialState<Item>());
  };

  private subscribe(householdId: string, onError: () => void): void {
    this.#unsubscribe?.();
    this.#unsubscribe = this.api.subscribe(
      householdId,
      (snapshot): void => this.receive(snapshot),
      (error): void => {
        console.error(error);
        onError();
      },
    );
  }

  /**
   * Домогосподарство щойно створено — правила можуть ще не бачити його й відхилити підписку. Тому
   * після першої відмови чекаємо, доки сервер підтвердить записи; друга — вже помилка.
   */
  private async resubscribe(householdId: string): Promise<void> {
    const run = this.#run;
    // SDK відхиляє очікування, коли змінився користувач.
    await this.api.waitForPendingWrites().catch((error: unknown): void => console.error(error));
    if (run === this.#run) {
      this.subscribe(householdId, (): void => this.#store.setState({ loadFailed: true }));
    }
  }

  private receive({ documents, fromCache }: RawItems): void {
    // Порожній кеш — ще не «позицій немає»: це знає лише сервер.
    if (fromCache && documents.length === 0 && this.#store.getState().loading) {
      this.#store.setState({ awaitingServer: true });
      return;
    }
    const items = documents.flatMap(({ id, raw }): Item[] => {
      const item = this.mapper.toEntity(id, raw);
      return item ? [item] : [];
    });
    this.#store.setState({ items, loading: false, awaitingServer: false, loadFailed: false });
  }
}
