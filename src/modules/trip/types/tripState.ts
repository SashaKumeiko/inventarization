import type { TripEntry } from "../entities/tripEntry.ts";
import type { TripItem } from "../entities/tripItem.ts";
import type { TripList } from "../entities/tripList.ts";

export interface TripState {
  /** Усі списки: активні (`archivedAt: null`) і архівні. */
  lists: readonly TripList[];
  /** Записи всіх списків; запис без свого списку чи позиції сюди не потрапляє (REQ-TRIP-04). */
  entries: readonly TripEntry[];
  /** Позиції всіх модулів (запаси й речі) — те, на що посилаються записи. */
  items: readonly TripItem[];
  /** Списки, записи чи позиції ще не відомі. Разом із `loadFailed` — сервер не відповів вчасно. */
  loading: boolean;
  /** Офлайн-кеш порожній: чи є дані, знає лише сервер. */
  awaitingServer: boolean;
  loadFailed: boolean;
  /** Сервер відхилив останню зміну списку чи запису; підписка сама поверне його дані. */
  writeFailed: boolean;
}
