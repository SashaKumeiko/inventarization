import { PRIORITY_DESIRABLE, PRIORITY_NECESSARY } from "../consts/priority.ts";
import type { Priority } from "../types/priority.ts";

/** Перемикання потреби дотиком: необхідно ↔ бажано. */
export function nextPriority(priority: Priority): Priority {
  return priority === PRIORITY_NECESSARY ? PRIORITY_DESIRABLE : PRIORITY_NECESSARY;
}
