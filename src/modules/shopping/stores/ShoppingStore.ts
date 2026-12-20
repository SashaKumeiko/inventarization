import type { ItemChanges } from "../../../shared/types/itemChanges.ts";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { Item } from "../../../shared/entities/item.ts";
import type { RawItems } from "../../../shared/types/rawItems.ts";
import type { ShoppingApi } from "../api/ShoppingApi.ts";
import { SHOPPING_STATUSES } from "../consts/shoppingStatuses.ts";
import type { ShoppingMapper } from "../mappers/ShoppingMapper.ts";

/** Скільки чекати першої відповіді, перш ніж замість лоадера показати помилку. */
const SERVER_ANSWER_TIMEOUT_MS = 10_000;

export interface ShoppingState {
  items: readonly Item[];
  /** Позиції ще не відомі. Разом із `loadFailed` — сервер не відповів вчасно. */
  loading: boolean;
  /** Офлайн-кеш порожній: чи є що купувати, знає лише сервер. */
  awaitingServer: boolean;
  loadFailed: boolean;
  /** «Завершити покупки» записано локально, а сервер ще не підтвердив пакет. */
  finishing: boolean;
  finishFailed: boolean;
  editFailed: boolean;
}

const initialState: ShoppingState = {
  items: [],
  loading: true,
  awaitingServer: false,
  loadFailed: false,
  finishing: false,
  finishFailed: false,
  editFailed: false,
};

interface Member {
  householdId: string;
  uid: string;
}

/** Позиції всіх модулів, які треба купити, у поточному домогосподарстві. */
export class ShoppingStore {
  readonly #store = createStore<ShoppingState>()((): ShoppingState => initialState);
  readonly state: Pick<StoreApi<ShoppingState>, "getState" | "subscribe"> = this.#store;
  #member: Member | null = null;
  #unsubscribe: (() => void) | null = null;
  #answerTimer: ReturnType<typeof setTimeout> | undefined;
  /** Номер запуску: `reset` його змінює, тож очікування зі старого запуску нічого не робить. */
  #run = 0;
  private readonly api: Pick<
    ShoppingApi,
    | "subscribe"
    | "waitForPendingWrites"
    | "setInCart"
    | "finishShopping"
    | "updateItem"
    | "deleteItem"
  >;
  private readonly mapper: ShoppingMapper;

  constructor(
    api: Pick<
      ShoppingApi,
      | "subscribe"
      | "waitForPendingWrites"
      | "setInCart"
      | "finishShopping"
      | "updateItem"
      | "deleteItem"
    >,
    mapper: ShoppingMapper,
  ) {
    this.api = api;
    this.mapper = mapper;
  }

  readonly start = (member: Member): void => {
    this.reset();
    this.#member = member;
    const { householdId } = member;
    this.#answerTimer = setTimeout((): void => {
      if (this.#store.getState().loading) {
        this.#store.setState({ loadFailed: true });
      }
    }, SERVER_ANSWER_TIMEOUT_MS);
    this.subscribe(householdId, (): void => void this.resubscribe(householdId));
  };

  /** Повторна спроба після помилки завантаження. */
  readonly retry = (): void => {
    if (this.#member) {
      this.start(this.#member);
    }
  };

  /** Firestore відразу повідомляє підписку про локальний запис і його можливий відкат. */
  readonly setInCart = (id: string, inCart: boolean): void => {
    const member = this.#member;
    if (!member) {
      return;
    }
    const item = this.#store.getState().items.find((known): boolean => known.id === id);
    const defaultQuantity = inCart && item && item.shoppingQuantity <= 0 ? 1 : undefined;
    this.api
      .setInCart(
        member.householdId,
        id,
        inCart,
        member.uid,
        ...(defaultQuantity === undefined ? [] : [defaultQuantity]),
      )
      .catch((error: unknown): void => {
        // Після відмови підписка сама поверне дані сервера.
        console.error(error);
      });
  };

  readonly setAllInCart = (inCart: boolean): void => {
    for (const item of this.#store.getState().items) {
      if (item.inCart !== inCart) {
        this.setInCart(item.id, inCart);
      }
    }
  };

  readonly finishShopping = (): void => {
    const member = this.#member;
    const purchases = this.#store
      .getState()
      .items.filter((item): boolean => item.inCart)
      .map((item): { id: string; quantity: number } => ({
        id: item.id,
        quantity: item.shoppingQuantity,
      }));
    if (!member || purchases.length === 0) {
      return;
    }
    this.#store.setState({ finishing: true, finishFailed: false });
    const done = (failed: boolean): void => {
      if (this.#member === member) {
        this.#store.setState({ finishing: false, finishFailed: failed });
      }
    };
    this.api.finishShopping(member.householdId, purchases, member.uid).then(
      (): void => done(false),
      (): void => done(true),
    );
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
    this.#store.setState(initialState);
  };

  private subscribe(householdId: string, onError: () => void): void {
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
   * Список покупок — стартовий екран, тож підписка стартує одразу після створення домогосподарства,
   * коли правила можуть ще не бачити його. Після першої відмови чекаємо, доки сервер підтвердить
   * записи; друга — вже помилка (як у `chemicals`).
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
    const items = documents.flatMap(({ id, raw }): Item[] => {
      const item = this.mapper.toEntity(id, raw);
      return item && SHOPPING_STATUSES.includes(item.status) ? [item] : [];
    });
    // У кеші можуть бути лише позиції «є», поки сервер ще не відповів.
    if (fromCache && items.length === 0 && this.#store.getState().loading) {
      this.#store.setState({ awaitingServer: true });
      return;
    }
    this.#store.setState({ items, loading: false, awaitingServer: false, loadFailed: false });
  }
}
