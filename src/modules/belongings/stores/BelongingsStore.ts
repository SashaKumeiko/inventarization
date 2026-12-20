import { createStore, type StoreApi } from "zustand/vanilla";
import { SERVER_ANSWER_TIMEOUT_MS } from "../../../shared/consts/timeouts.ts";
import type { Member } from "../../../shared/types/member.ts";
import type { RawItems } from "../../../shared/types/rawItems.ts";
import type { BelongingsApi } from "../api/BelongingsApi.ts";
import { INITIAL_BELONGINGS_STATE } from "../consts/initialBelongingsState.ts";
import type { Belonging } from "../entities/belonging.ts";
import type { BelongingMapper } from "../mappers/BelongingMapper.ts";
import type { BelongingChanges, NewBelonging } from "../types/belonging.ts";
import type { BelongingsState } from "../types/belongingsState.ts";

/** Речі всіх розділів поточного домогосподарства. */
export class BelongingsStore {
  readonly #store = createStore<BelongingsState>()((): BelongingsState => INITIAL_BELONGINGS_STATE);
  readonly state: Pick<StoreApi<BelongingsState>, "getState" | "subscribe"> = this.#store;
  #member: Member | null = null;
  #unsubscribe: (() => void) | null = null;
  #answerTimer: ReturnType<typeof setTimeout> | undefined;
  /** Номер запуску: `reset` його змінює, тож очікування зі старого запуску нічого не робить. */
  #run = 0;
  private readonly api: Pick<
    BelongingsApi,
    "subscribe" | "waitForPendingWrites" | "add" | "updateItem" | "deleteItem"
  >;
  private readonly mapper: BelongingMapper;

  constructor(
    api: Pick<
      BelongingsApi,
      "subscribe" | "waitForPendingWrites" | "add" | "updateItem" | "deleteItem"
    >,
    mapper: BelongingMapper,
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

  /**
   * Річ одразу приходить у підписку з локального кешу, тож чекати не треба. Повертає `true`, якщо
   * сервер підтвердив запис; відмова зберігає назву для повідомлення.
   */
  readonly add = async (item: Omit<NewBelonging, "updatedBy">): Promise<boolean> => {
    const member = this.#member;
    if (!member) {
      return false;
    }
    this.#store.setState({ rejectedName: null });
    try {
      await this.api.add(member.householdId, this.mapper.toDto({ ...item, updatedBy: member.uid }));
      return true;
    } catch (error: unknown) {
      console.error(error);
      if (this.#member === member) {
        this.#store.setState({ rejectedName: item.name });
      }
      return false;
    }
  };

  /** Пише лише змінені поля (ADR-009); після відмови підписка сама поверне дані сервера. */
  readonly updateItem = (id: string, changes: BelongingChanges): void => {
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
    this.#store.setState(INITIAL_BELONGINGS_STATE);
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
   * Домогосподарство щойно створено — правила можуть ще не бачити його й відхилити підписку. Тому
   * після першої відмови чекаємо, доки сервер підтвердить записи; друга — вже помилка (як у
   * `InventoryStore`).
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
    // Порожній кеш — ще не «речей немає»: це знає лише сервер.
    if (fromCache && documents.length === 0 && this.#store.getState().loading) {
      this.#store.setState({ awaitingServer: true });
      return;
    }
    const items = documents.flatMap(({ id, raw }): Belonging[] => {
      const item = this.mapper.toEntity(id, raw);
      return item ? [item] : [];
    });
    this.#store.setState({ items, loading: false, awaitingServer: false, loadFailed: false });
  }
}
