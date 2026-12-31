import { createStore, type StoreApi } from "zustand/vanilla";
import { ItemsSubscription } from "../../../shared/store/ItemsSubscription.ts";
import type { Member } from "../../../shared/types/member.ts";
import type { BelongingsApi } from "../api/BelongingsApi.ts";
import { INITIAL_BELONGINGS_STATE } from "../consts/initialBelongingsState.ts";
import type { Belonging } from "../entities/belonging.ts";
import type { BelongingMapper } from "../mappers/BelongingMapper.ts";
import type { BelongingChanges, NewBelonging } from "../types/belonging.ts";
import type { BelongingsState } from "../types/belongingsState.ts";

type BelongingsStoreApi = Pick<
  BelongingsApi,
  "subscribe" | "waitForPendingWrites" | "add" | "updateItem" | "deleteItem"
>;

/** Речі всіх розділів поточного домогосподарства. */
export class BelongingsStore {
  readonly #store = createStore<BelongingsState>()((): BelongingsState => INITIAL_BELONGINGS_STATE);
  readonly state: Pick<StoreApi<BelongingsState>, "getState" | "subscribe"> = this.#store;
  private readonly subscription: ItemsSubscription<Belonging, BelongingChanges, BelongingsState>;
  private readonly api: BelongingsStoreApi;
  private readonly mapper: BelongingMapper;

  constructor(api: BelongingsStoreApi, mapper: BelongingMapper) {
    this.api = api;
    this.mapper = mapper;
    this.subscription = new ItemsSubscription(this.#store, api, {
      initialState: INITIAL_BELONGINGS_STATE,
      decode: (id, raw): Belonging | null => mapper.toEntity(id, raw),
      // У кеші можуть бути лише запаси, поки сервер ще не відповів.
      awaitServerWhenEmpty: "items",
    });
  }

  readonly start = (member: Member): void => this.subscription.start(member);

  /** Повторна спроба після помилки завантаження. */
  readonly retry = (): void => this.subscription.retry();

  /**
   * Річ одразу приходить у підписку з локального кешу, тож чекати не треба. Повертає `true`, якщо
   * сервер підтвердив запис; відмова зберігає назву для повідомлення.
   */
  readonly add = (item: Omit<NewBelonging, "updatedBy">): Promise<boolean> =>
    this.subscription.add(item.name, (member): Promise<void> =>
      this.api.add(member.householdId, this.mapper.toDto({ ...item, updatedBy: member.uid })),
    );

  /** Пише лише змінені поля (ADR-009); після відмови підписка сама поверне дані сервера. */
  readonly updateItem = (id: string, changes: BelongingChanges): void =>
    this.subscription.updateItem(id, changes);

  readonly deleteItem = (id: string): void => this.subscription.deleteItem(id);

  readonly reset = (): void => this.subscription.reset();
}
