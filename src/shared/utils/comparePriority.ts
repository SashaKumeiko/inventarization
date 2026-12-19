import { PRIORITIES } from "../consts/priority.ts";
import type { Priority } from "../types/priority.ts";

export function comparePriority(a: Priority, b: Priority): number {
  return PRIORITIES.indexOf(a) - PRIORITIES.indexOf(b);
}
