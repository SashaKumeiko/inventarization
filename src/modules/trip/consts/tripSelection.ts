import type { TripSelection } from "../types/tripSelection.ts";

/** Нічого не вибрано: екран показує перший активний список; додавання пропонує вибір списків. */
export const INITIAL_TRIP_SELECTION: TripSelection = {
  listId: null,
  addOnlyToSelected: false,
};
