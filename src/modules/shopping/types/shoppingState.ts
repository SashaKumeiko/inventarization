import type { Item } from "../../../shared/entities/item.ts";

export interface ShoppingState {
  items: readonly Item[];
  /** Позиції ще не відомі. Разом із `loadFailed` — сервер не відповів вчасно. */
  loading: boolean;
  /** Офлайн-кеш порожній: чи є що купувати, знає лише сервер. */
  awaitingServer: boolean;
  loadFailed: boolean;
  /** «Завершити покупки» записано локально, а сервер ще не підтвердив пакет. */
  finishing: boolean;
  finishFailed: boolean;
  editFailed: boolean;
}
