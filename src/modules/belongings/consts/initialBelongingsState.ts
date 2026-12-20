import type { BelongingsState } from "../types/belongingsState.ts";

export const INITIAL_BELONGINGS_STATE: BelongingsState = {
  items: [],
  loading: true,
  awaitingServer: false,
  loadFailed: false,
  rejectedName: null,
  editFailed: false,
};
