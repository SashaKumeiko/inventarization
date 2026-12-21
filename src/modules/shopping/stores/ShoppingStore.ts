import { createStore, type StoreApi } from "zustand/vanilla";
import type { Item } from "../../../shared/entities/item.ts";
import { ItemsSubscription } from "../../../shared/store/ItemsSubscription.ts";
import type { ItemChanges } from "../../../shared/types/itemChanges.ts";
import type { Member } from "../../../shared/types/member.ts";
import type { ShoppingApi } from "../api/ShoppingApi.ts";
import { INITIAL_SHOPPING_STATE } from "../consts/initialShoppingState.ts";
import { SHOPPING_STATUSES } from "../consts/shoppingStatuses.ts";
import type { ShoppingMapper } from "../mappers/ShoppingMapper.ts";
import type { ShoppingState } from "../types/shoppingState.ts";

type ShoppingStoreApi = Pick<
  ShoppingApi,
  | "subscribe"
  | "waitForPendingWrites"
  | "setInCart"
  | "finishShopping"
  | "updateItem"
  | "deleteItem"
>;

/** Позиції всіх модулів, які треба купити, у поточному домогосподарстві. */
export class ShoppingStore {
  readonly #store = createStore<ShoppingState>()((): ShoppingState => INITIAL_SHOPPING_STATE);
  readonly state: Pick<StoreApi<ShoppingState>, "getState" | "subscribe"> = this.#store;
  private readonly subscription: ItemsSubscription<Item, ItemChanges, ShoppingState>;
  private readonly api: ShoppingStoreApi;

  constructor(api: ShoppingStoreApi, mapper: ShoppingMapper) {
    this.api = api;
    this.subscription = new ItemsSubscription(this.#store, api, {
      initialState: INITIAL_SHOPPING_STATE,
      decode: (id, raw): Item | null => mapper.toEntity(id, raw),
      filter: (item): boolean => SHOPPING_STATUSES.includes(item.status),
      // У кеші можуть бути лише позиції «є», поки сервер ще не відповів.
      awaitServerWhenEmpty: "items",
    });
  }

  readonly start = (member: Member): void => this.subscription.start(member);

  /** Повторна спроба після помилки завантаження. */
  readonly retry = (): void => this.subscription.retry();

  /** Firestore відразу повідомляє підписку про локальний запис і його можливий відкат. */
  readonly setInCart = (id: string, inCart: boolean): void => {
    const member = this.subscription.member;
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
    const member = this.subscription.member;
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
      if (this.subscription.member === member) {
        this.#store.setState({ finishing: false, finishFailed: failed });
      }
    };
    this.api.finishShopping(member.householdId, purchases, member.uid).then(
      (): void => done(false),
      (): void => done(true),
    );
  };

  readonly updateItem = (id: string, changes: ItemChanges): void =>
    this.subscription.updateItem(id, changes);

  readonly deleteItem = (id: string): void => this.subscription.deleteItem(id);

  readonly reset = (): void => this.subscription.reset();
}
