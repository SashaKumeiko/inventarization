import { STATUSES } from "../consts/status.ts";
import type { Priority } from "../types/priority.ts";
import type { Status } from "../types/status.ts";
import { comparePriority } from "./comparePriority.ts";

const collator = new Intl.Collator("uk");

/** Порівняння текстів за українським алфавітом. */
export function compareText(a: string, b: string): number {
  return collator.compare(a, b);
}

/** Порівняння позицій за назвою. */
export function byName(a: { name: string }, b: { name: string }): number {
  return compareText(a.name, b.name);
}

/** «Немає» зверху: у `STATUSES` порядок зворотний. */
export function byStatus(a: { status: Status }, b: { status: Status }): number {
  return STATUSES.indexOf(b.status) - STATUSES.indexOf(a.status);
}

/** Спочатку «необхідно», потім «бажано» — порядок `PRIORITIES`, а не алфавіту. */
export function byPriority(a: { priority: Priority }, b: { priority: Priority }): number {
  return comparePriority(a.priority, b.priority);
}
