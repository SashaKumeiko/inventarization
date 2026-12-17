import { createStore, type StoreApi } from "zustand/vanilla";
import type { Public } from "../../../shared/types/public.ts";
import type { ShareApi } from "../api/ShareApi.ts";

export interface InviteShareState {
  /** Підсумок останнього натискання «Поділитися», який треба показати; `null` — нічого. */
  result: "copied" | "failed" | null;
}

/** Надсилання запрошення: системне меню або, якщо воно недоступне, копіювання коду. */
export class InviteShareStore {
  readonly #store = createStore<InviteShareState>()((): InviteShareState => ({ result: null }));
  readonly state: Pick<StoreApi<InviteShareState>, "getState" | "subscribe"> = this.#store;
  private readonly api: Public<ShareApi>;

  constructor(api: Public<ShareApi>) {
    this.api = api;
  }

  /** `text` — для системного меню, `code` — для буфера обміну. */
  readonly share = async (text: string, code: string): Promise<void> => {
    this.clear();
    if (this.api.canShare()) {
      try {
        await this.api.share(text);
        return;
      } catch (error) {
        // Користувач сам закрив меню: ні помилки, ні копіювання.
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error(error);
      }
    }
    try {
      await this.api.copyText(code);
      this.#store.setState({ result: "copied" });
    } catch (error) {
      console.error(error);
      this.#store.setState({ result: "failed" });
    }
  };

  readonly clear = (): void => {
    this.#store.setState({ result: null });
  };
}
