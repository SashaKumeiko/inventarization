import { createStore, type StoreApi } from "zustand/vanilla";
import type { Public } from "../../../shared/types/public.ts";
import type { ConnectivityApi } from "../api/ConnectivityApi.ts";

export interface ConnectivityState {
  /** Браузер вважає, що мережа є; `false` — точно офлайн. */
  online: boolean;
}

/** Чи є мережа: захист маршрутів показує «Немає з'єднання», коли кеш не знає даних. */
export class ConnectivityStore {
  readonly #store = createStore<ConnectivityState>()((): ConnectivityState => ({ online: true }));
  readonly state: Pick<StoreApi<ConnectivityState>, "getState" | "subscribe"> = this.#store;
  private readonly api: Public<ConnectivityApi>;

  constructor(api: Public<ConnectivityApi>) {
    this.api = api;
  }

  /** Викликається один раз із кореня композиції; підписка живе весь час роботи застосунку. */
  readonly start = (): void => {
    this.#store.setState({ online: this.api.isOnline() });
    this.api.subscribe((online): void => {
      this.#store.setState({ online });
    });
  };
}
