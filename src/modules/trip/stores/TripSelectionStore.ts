import { persist } from "zustand/middleware";
import { createStore, type StoreApi } from "zustand/vanilla";
import { INITIAL_TRIP_SELECTION } from "../consts/tripSelection.ts";
import type { TripSelection } from "../types/tripSelection.ts";

/**
 * Вибраний список «Валізи» (REQ-TRIP-01). Вибір належить телефону, а не акаунту, тож вихід його
 * не скидає (ADR-028, прості налаштування вигляду). Чи є такий список, вирішує viewmodel: id
 * видаленого чи чужого списку означає «перший активний». Пошкоджений запис — нічого не вибрано.
 */
export class TripSelectionStore {
  readonly state: Pick<StoreApi<TripSelection>, "getState" | "subscribe">;
  readonly #store: StoreApi<TripSelection>;

  constructor() {
    this.#store = createStore<TripSelection>()(
      persist((): TripSelection => INITIAL_TRIP_SELECTION, {
        name: "trip.selection",
        merge: (persisted, current): TripSelection => {
          if (typeof persisted !== "object" || persisted === null) {
            return current;
          }
          const { listId, addOnlyToSelected } = persisted as Partial<Record<string, unknown>>;
          return {
            listId: typeof listId === "string" ? listId : current.listId,
            addOnlyToSelected:
              typeof addOnlyToSelected === "boolean"
                ? addOnlyToSelected
                : current.addOnlyToSelected,
          };
        },
      }),
    );
    this.state = this.#store;
  }

  readonly select = (listId: string | null): void => {
    this.#store.setState({ listId });
  };

  readonly setAddOnlyToSelected = (addOnlyToSelected: boolean): void => {
    this.#store.setState({ addOnlyToSelected });
  };
}
