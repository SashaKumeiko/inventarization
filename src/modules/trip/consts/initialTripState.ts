import type { TripState } from "../types/tripState.ts";

export const INITIAL_TRIP_STATE: TripState = {
  lists: [],
  entries: [],
  items: [],
  loading: true,
  awaitingServer: false,
  loadFailed: false,
  writeFailed: false,
};
