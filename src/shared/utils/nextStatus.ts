import { STATUSES } from "../consts/status.ts";
import type { Status } from "../types/status.ts";

/** Наступний статус по колу: є → мало → немає → є (Q-01). */
export function nextStatus(status: Status): Status {
  return STATUSES[STATUSES.indexOf(status) + 1] ?? STATUSES[0];
}
