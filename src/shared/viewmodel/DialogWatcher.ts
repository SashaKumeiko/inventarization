import { createStore, type StoreApi } from "zustand/vanilla";
import type { ViewSource } from "./ViewModel.ts";

/**
 * Стан відкритого вікна viewmodel, яке само закривається, щойно його дані зникли (REFACTOR-03).
 * Стежить за переданими `sources` лише поки вікно відкрите; коли `subscribe()` відписується
 * (екран розмонтовано), підписка на `sources` також знімається — без витоку.
 */
export class DialogWatcher<Dialog extends { kind: string | null }> {
  readonly #store: StoreApi<Dialog>;
  readonly state: ViewSource & Pick<StoreApi<Dialog>, "getState">;
  readonly #closed: Dialog;
  readonly #sources: readonly ViewSource[];
  #unwatch: (() => void) | null = null;
  #listeners = 0;

  constructor(closed: Dialog, sources: readonly ViewSource[]) {
    this.#closed = closed;
    this.#sources = sources;
    this.#store = createStore<Dialog>()((): Dialog => closed);
    this.state = {
      getState: (): Dialog => this.#store.getState(),
      subscribe: (onChange: () => void): (() => void) => {
        this.#listeners += 1;
        const unsubscribe = this.#store.subscribe(onChange);
        return (): void => {
          unsubscribe();
          this.#listeners = Math.max(0, this.#listeners - 1);
          if (this.#listeners === 0) {
            this.unwatch();
          }
        };
      },
    };
  }

  getState(): Dialog {
    return this.#store.getState();
  }

  open(dialog: Dialog, isVisible: () => boolean): void {
    this.unwatch();
    this.#store.setState(dialog);
    const closeIfGone = (): void => {
      if (!isVisible()) {
        this.close();
      }
    };
    const unsubscribes = this.#sources.map((source): (() => void) => source.subscribe(closeIfGone));
    this.#unwatch = (): void => {
      for (const unsubscribe of unsubscribes) {
        unsubscribe();
      }
    };
  }

  close(override?: Partial<Dialog>): void {
    this.unwatch();
    this.#store.setState(override ? { ...this.#closed, ...override } : this.#closed);
  }

  private unwatch(): void {
    this.#unwatch?.();
    this.#unwatch = null;
  }
}
