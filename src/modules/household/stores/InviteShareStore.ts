import { createStore, type StoreApi } from "zustand/vanilla";
import type { Public } from "../../../shared/types/public.ts";
import type { ShareApi } from "../api/ShareApi.ts";

export interface InviteShareState {
  /**
   * Підсумок останнього «Копіювати» чи «Поділитися», який треба показати; `null` — нічого.
   * `shareFailed` — не вдалося ні системне меню, ні копіювання замість нього.
   */
  result: "copied" | "copyFailed" | "shareFailed" | null;
}

/** Код запрошення: копіювання в буфер обміну й надсилання системним меню (з копіюванням замість нього). */
export class InviteShareStore {
  readonly #store = createStore<InviteShareState>()((): InviteShareState => ({ result: null }));
  readonly state: Pick<StoreApi<InviteShareState>, "getState" | "subscribe"> = this.#store;
  private readonly api: Public<ShareApi>;

  constructor(api: Public<ShareApi>) {
    this.api = api;
  }

  readonly copy = async (code: string): Promise<void> => {
    this.clear();
    await this.copyCode(code, "copyFailed");
  };

  /** `text` — для системного меню, `code` — для буфера обміну, якщо меню недоступне. */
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
    await this.copyCode(code, "shareFailed");
  };

  readonly clear = (): void => {
    this.#store.setState({ result: null });
  };

  private async copyCode(code: string, failure: "copyFailed" | "shareFailed"): Promise<void> {
    try {
      await this.api.copyText(code);
      this.#store.setState({ result: "copied" });
    } catch (error) {
      console.error(error);
      this.#store.setState({ result: failure });
    }
  }
}
