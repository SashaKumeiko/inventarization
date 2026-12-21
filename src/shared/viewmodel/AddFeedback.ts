import { createStore, type StoreApi } from "zustand/vanilla";
import { ADD_SERVER_TIMEOUT_MS } from "../consts/timeouts.ts";
import type { AddFeedbackTexts, AddFeedbackView } from "../types/addFeedback.ts";

type AddStatus = "idle" | "adding" | "saved" | "syncing" | "offline";

interface AddFeedbackState {
  status: AddStatus;
  addedName: string | null;
  /** Номер додавання: відповідь старого додавання не затирає стан нового. */
  requestId: number;
}

const initialState: AddFeedbackState = { status: "idle", addedName: null, requestId: 0 };

/**
 * Стан форми швидкого додавання — частина viewmodel (ADR-028, як `ListSearch`). Без мережі —
 * одразу «збережеться, коли з'явиться мережа»; з мережею — лоадер, доки сервер не підтвердить
 * запис, а після `ADD_SERVER_TIMEOUT_MS` — «синхронізується» (запис уже в офлайн-кеші). Відмову
 * показує store (назва відхиленої позиції), тут вона лише прибирає лоадер.
 */
export class AddFeedback {
  readonly #store: StoreApi<AddFeedbackState>;
  readonly state: Pick<StoreApi<AddFeedbackState>, "getState" | "subscribe">;

  constructor() {
    this.#store = createStore<AddFeedbackState>()((): AddFeedbackState => initialState);
    this.state = this.#store;
  }

  /**
   * Стежить за записом `saved` (store повертає, чи підтвердив його сервер). Повертає `false`, якщо
   * сервер відмовив раніше, ніж минув час очікування.
   */
  async track(name: string, saved: Promise<boolean>, online: boolean): Promise<boolean> {
    const requestId = this.#store.getState().requestId + 1;
    if (!online) {
      this.#store.setState({ status: "offline", addedName: name, requestId });
      return true;
    }
    this.#store.setState({ status: "adding", addedName: null, requestId });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const outcome = await Promise.race<"saved" | "failed" | "syncing">([
      saved.then((ok): "saved" | "failed" => (ok ? "saved" : "failed")),
      new Promise<"syncing">((resolve): void => {
        timer = setTimeout((): void => resolve("syncing"), ADD_SERVER_TIMEOUT_MS);
      }),
    ]);
    clearTimeout(timer);
    this.#settle(
      requestId,
      outcome !== "failed",
      outcome === "syncing" ? "syncing" : "saved",
      name,
    );
    if (outcome === "syncing") {
      void saved.then((ok): void => this.#settle(requestId, ok, "saved", name));
    }
    return outcome !== "failed";
  }

  /** Прибирає підтвердження: користувач почав нову назву чи закрив форму. */
  readonly clear = (): void => {
    const { status, addedName, requestId } = this.#store.getState();
    if (status !== "idle" || addedName !== null) {
      this.#store.setState({ status: "idle", addedName: null, requestId: requestId + 1 });
    }
  };

  /** Знімок для `createView()` viewmodel. */
  view(texts: AddFeedbackTexts): AddFeedbackView {
    const { status, addedName } = this.#store.getState();
    return {
      adding: status === "adding",
      success: addedName === null ? null : this.#success(status, addedName, texts),
    };
  }

  #settle(requestId: number, ok: boolean, status: "saved" | "syncing", name: string): void {
    if (this.#store.getState().requestId === requestId) {
      this.#store.setState(
        ok
          ? { status, addedName: name, requestId }
          : { status: "idle", addedName: null, requestId },
      );
    }
  }

  #success(status: AddStatus, name: string, texts: AddFeedbackTexts): string {
    if (status === "offline") return texts.addQueued(name);
    if (status === "syncing") return texts.addSyncing(name);
    return texts.addSucceeded(name);
  }
}
