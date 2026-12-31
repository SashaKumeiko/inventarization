import type { Item } from "../../../shared/entities/item.ts";

/** Відмови сервера в записах одного розділу. */
export interface StockFailures {
  /** Назва останньої позиції, яку сервер відмовився зберегти. */
  rejectedName: string | null;
  /** Позиція, статус якої сервер відмовився змінити. */
  rejectedStatusId: string | null;
  /** Сервер відмовився зберегти зміни чи видалити позицію. */
  editFailed: boolean;
}

export interface StocksState {
  /** Запаси всіх розділів; розділ кожного — `module`. */
  items: readonly Item[];
  /**
   * Сервер ще не підтвердив перелік: позиції з кешу вже є в `items`, але порожній розділ може
   * виявитися непорожнім. Разом із `loadFailed` — сервер не відповів вчасно.
   */
  loading: boolean;
  /** Кеш відповів, сервер — ще ні. */
  awaitingServer: boolean;
  loadFailed: boolean;
  /** Відмови за id розділу: на екрані розділу видно лише його власні. */
  failures: Readonly<Record<string, StockFailures>>;
}
