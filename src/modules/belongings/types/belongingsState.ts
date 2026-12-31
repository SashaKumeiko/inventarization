import type { Belonging } from "../entities/belonging.ts";

export interface BelongingsState {
  /** Речі всіх розділів, зокрема невідомих каталогу; розділ кожної — `module`. */
  items: readonly Belonging[];
  /** Речі ще не відомі. Разом із `loadFailed` — сервер не відповів вчасно. */
  loading: boolean;
  /** В офлайн-кеші немає речей: чи вони є, знає лише сервер. */
  awaitingServer: boolean;
  loadFailed: boolean;
  /** Назва останньої речі, яку сервер відмовився зберегти. */
  rejectedName: string | null;
  editFailed: boolean;
}
