import type { StoreApi } from "zustand/vanilla";
import { SERVER_ANSWER_TIMEOUT_MS } from "../consts/timeouts.ts";
import type { Member } from "../types/member.ts";
import type { RawDocuments } from "../types/rawDocuments.ts";

/** Спільні поля стану підписки на позиції (`StocksStore`, `BelongingsStore`, `ShoppingStore`). */
export interface ItemsSubscriptionState<Item> {
  items: readonly Item[];
  loading: boolean;
  awaitingServer: boolean;
  loadFailed: boolean;
  editFailed?: boolean;
  rejectedName?: string | null;
}

/** Мінімальний інтерфейс api для життєвого циклу підписки й базових операцій запису. */
export interface ItemsSubscriptionApi<Changes extends object> {
  subscribe: (
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ) => () => void;
  waitForPendingWrites: () => Promise<void>;
  updateItem: (
    householdId: string,
    id: string,
    changes: Changes,
    updatedBy: string,
  ) => Promise<void>;
  deleteItem: (householdId: string, id: string) => Promise<void>;
}

interface ItemsSubscriptionOptions<Item, State extends ItemsSubscriptionState<Item>> {
  initialState: State;
  decode: (id: string, raw: unknown) => Item | null;
  filter?: (item: Item) => boolean;
  /**
   * Що завершує завантаження. `items` (за замовчуванням) — перша позиція, хоч би й з кешу: без
   * позицій кеш міг мати лише чужі документи. `server` — лише відповідь сервера, а позиції з кешу
   * видно одразу: для екранів, де частина переліку може бути порожньою (`StocksStore`).
   */
  loadedBy?: "items" | "server";
}

/**
 * Спільний життєвий цикл підписки для stores над `items`: старт, таймер очікування відповіді
 * сервера, повторна підписка після першої відмови, перевірка порожнього кешу, `add`, `updateItem`,
 * `deleteItem` і `reset` (REFACTOR-02).
 */
export class ItemsSubscription<
  Item,
  Changes extends object,
  State extends ItemsSubscriptionState<Item>,
> {
  #member: Member | null = null;
  #unsubscribe: (() => void) | null = null;
  #answerTimer: ReturnType<typeof setTimeout> | undefined;
  /** Номер запуску: `reset` його змінює, тож очікування зі старого запуску нічого не робить. */
  #run = 0;
  private readonly store: StoreApi<State>;
  private readonly api: ItemsSubscriptionApi<Changes>;
  private readonly initialState: State;
  private readonly decode: (id: string, raw: unknown) => Item | null;
  private readonly filter: ((item: Item) => boolean) | undefined;
  private readonly loadedBy: "items" | "server";

  constructor(
    store: StoreApi<State>,
    api: ItemsSubscriptionApi<Changes>,
    options: ItemsSubscriptionOptions<Item, State>,
  ) {
    this.store = store;
    this.api = api;
    this.initialState = options.initialState;
    this.decode = options.decode;
    this.filter = options.filter;
    this.loadedBy = options.loadedBy ?? "items";
  }

  get member(): Member | null {
    return this.#member;
  }

  readonly start = (member: Member): void => {
    this.reset();
    this.#member = member;
    this.#answerTimer = setTimeout((): void => {
      if (this.store.getState().loading) {
        this.patch({ loadFailed: true });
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

  /**
   * Запис від імені учасника: `true` — сервер підтвердив. Відмову після виходу `onReject` уже не
   * отримує.
   */
  readonly write = async (
    action: (member: Member) => Promise<void>,
    onReject: () => void,
  ): Promise<boolean> => {
    const member = this.#member;
    if (!member) {
      return false;
    }
    try {
      await action(member);
      return true;
    } catch (error: unknown) {
      console.error(error);
      if (this.#member === member) {
        onReject();
      }
      return false;
    }
  };

  /** Повертає `true`, якщо сервер підтвердив запис; відмова зберігає `rejectedName`. */
  readonly add = async (
    name: string,
    action: (member: Member) => Promise<void>,
  ): Promise<boolean> => {
    if (!this.#member) {
      return false;
    }
    this.patch({ rejectedName: null });
    return this.write(action, (): void => this.patch({ rejectedName: name }));
  };

  /** Пише лише змінені поля (ADR-009); після відмови підписка сама поверне дані сервера. */
  readonly updateItem = (id: string, changes: Changes): void => {
    if (Object.keys(changes).length > 0) {
      this.edit(({ householdId, uid }): Promise<void> =>
        this.api.updateItem(householdId, id, changes, uid),
      );
    }
  };

  readonly deleteItem = (id: string): void =>
    this.edit(({ householdId }): Promise<void> => this.api.deleteItem(householdId, id));

  readonly reset = (): void => {
    this.#unsubscribe?.();
    this.#unsubscribe = null;
    clearTimeout(this.#answerTimer);
    this.#run += 1;
    this.#member = null;
    this.store.setState(this.initialState);
  };

  /** Зміна чи видалення: нова спроба прибирає `editFailed`, відмова ставить. */
  private edit(action: (member: Member) => Promise<void>): void {
    if (this.#member) {
      this.patch({ editFailed: false });
      void this.write(action, (): void => this.patch({ editFailed: true }));
    }
  }

  private patch(changes: Partial<ItemsSubscriptionState<Item>>): void {
    this.store.setState((state): State => ({ ...state, ...changes }));
  }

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
      this.subscribe(householdId, (): void => this.patch({ loading: false, loadFailed: true }));
    }
  }

  private receive({ documents, fromCache }: RawDocuments): void {
    const items = documents.flatMap(({ id, raw }): Item[] => {
      const item = this.decode(id, raw);
      if (!item) {
        return [];
      }
      return this.filter && !this.filter(item) ? [] : [item];
    });
    if (
      fromCache &&
      this.store.getState().loading &&
      (items.length === 0 || this.loadedBy === "server")
    ) {
      this.patch({ items, awaitingServer: true });
      return;
    }
    this.patch({
      items,
      loading: false,
      awaitingServer: false,
      loadFailed: false,
    });
  }
}
