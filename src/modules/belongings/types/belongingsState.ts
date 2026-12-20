import type { Belonging } from "../entities/belonging.ts";

export interface BelongingsState {
  /** Речі всіх розділів; розділ кожної — `module`. */
  items: readonly Belonging[];
  /** Речі ще не відомі. Разом із `loadFailed` — сервер не відповів вчасно. */
  loading: boolean;
  /** Офлайн-кеш порожній: чи є речі, знає лише сервер. */
  awaitingServer: boolean;
  loadFailed: boolean;
  /** Назва останньої речі, яку сервер відмовився зберегти. */
  rejectedName: string | null;
  editFailed: boolean;
}
