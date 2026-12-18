import { createStore, type StoreApi } from "zustand/vanilla";
import type { Item } from "../../../shared/entities/item.ts";
import type { RawItems } from "../../../shared/types/rawItems.ts";
import type { ShoppingApi } from "../api/ShoppingApi.ts";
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
}

const initialState: ShoppingState = {
  items: [],
  loading: true,
  awaitingServer: false,
  loadFailed: false,
};

/** Позиції всіх модулів, які треба купити, у поточному домогосподарстві. */
export class ShoppingStore {
  readonly #store = createStore<ShoppingState>()((): ShoppingState => initialState);
  readonly state: Pick<StoreApi<ShoppingState>, "getState" | "subscribe"> = this.#store;
  #householdId: string | null = null;
  #unsubscribe: (() => void) | null = null;
  #answerTimer: ReturnType<typeof setTimeout> | undefined;
  /** Номер запуску: `reset` його змінює, тож очікування зі старого запуску нічого не робить. */
  #run = 0;
  private readonly api: Pick<ShoppingApi, "subscribe" | "waitForPendingWrites">;
  private readonly mapper: ShoppingMapper;

  constructor(
    api: Pick<ShoppingApi, "subscribe" | "waitForPendingWrites">,
    mapper: ShoppingMapper,
  ) {
    this.api = api;
    this.mapper = mapper;
  }

  readonly start = ({ householdId }: { householdId: string }): void => {
    this.reset();
    this.#householdId = householdId;
    this.#answerTimer = setTimeout((): void => {
      if (this.#store.getState().loading) {
        this.#store.setState({ loadFailed: true });
      }
    }, SERVER_ANSWER_TIMEOUT_MS);
    this.subscribe(householdId, (): void => void this.resubscribe(householdId));
  };

  /** Повторна спроба після помилки завантаження. */
  readonly retry = (): void => {
    if (this.#householdId) {
      this.start({ householdId: this.#householdId });
    }
  };

  readonly reset = (): void => {
    this.#unsubscribe?.();
    this.#unsubscribe = null;
    clearTimeout(this.#answerTimer);
    this.#run += 1;
    this.#householdId = null;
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
    // Порожній кеш — ще не «купувати нічого»: це знає лише сервер.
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
