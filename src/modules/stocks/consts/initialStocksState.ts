import type { StockFailures, StocksState } from "../types/stocksState.ts";

export const INITIAL_STOCKS_STATE: StocksState = {
  items: [],
  loading: true,
  awaitingServer: false,
  loadFailed: false,
  failures: {},
};

/** Розділ, у якому сервер нічого не відхилив. */
export const NO_FAILURES: StockFailures = {
  rejectedName: null,
  rejectedStatusId: null,
  editFailed: false,
};
