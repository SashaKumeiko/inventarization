import { createStore, type StoreApi } from "zustand/vanilla";
import type { Public } from "../../../shared/types/public.ts";
import type { ServiceWorkerApi, ServiceWorkerControl } from "../api/ServiceWorkerApi.ts";

// Тести viewmodel підміняють api, але не імпортують api/ (ADR-028): тип керування — звідси.
export type { ServiceWorkerControl };

/**
 * `idle` — оновлень немає; `available` — нова версія чекає; `dismissed` — користувач відклав
 * оновлення («Пізніше»), наступна нова версія знову дасть `available`; `updating` — користувач
 * натиснув «Оновити».
 */
export type UpdateStatus = "idle" | "available" | "dismissed" | "updating";

export interface UpdateState {
  status: UpdateStatus;
}

/**
 * Стан оновлення застосунку (ADR-028): назовні лише читання (`state`), змінюють його дії-методи.
 * Api передає корінь композиції в `app/` (ADR-027).
 */
export class UpdateStore {
  readonly #store = createStore<UpdateState>()((): UpdateState => ({ status: "idle" }));
  readonly state: Pick<StoreApi<UpdateState>, "getState" | "subscribe"> = this.#store;
  /** Керування service worker після `register`; рендер його не читає. */
  #control: ServiceWorkerControl | null = null;
  private readonly api: Public<ServiceWorkerApi>;

  constructor(api: Public<ServiceWorkerApi>) {
    this.api = api;
  }

  /** Реєструє service worker. Викликається один раз із `main.tsx`, поза React. */
  readonly register = (): void => {
    this.#control = this.api.register((): void => {
      this.#store.setState({ status: "available" });
    });
  };

  /** Активує нову версію; помилку активації не кидає, а повертає стан `available`. */
  readonly applyUpdate = async (): Promise<void> => {
    if (!this.#control || this.#store.getState().status !== "available") {
      return;
    }
    this.#store.setState({ status: "updating" });
    try {
      // Після активації нової версії сторінка перезавантажиться сама, тож стан лишається `updating`.
      await this.#control.activateUpdate();
    } catch {
      this.#store.setState({ status: "available" });
    }
  };

  readonly dismiss = (): void => {
    this.#store.setState({ status: "dismissed" });
  };
}
