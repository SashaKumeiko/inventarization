import type { ShoppingState } from "../types/shoppingState.ts";

export const INITIAL_SHOPPING_STATE: ShoppingState = {
  items: [],
  loading: true,
  awaitingServer: false,
  loadFailed: false,
  finishing: false,
  finishFailed: false,
  editFailed: false,
};
