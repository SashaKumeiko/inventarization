import type { Status } from "../../../shared/types/status.ts";

/**
 * Позиція запасів чи річ так, як її бачить «Валіза»: лише те, що потрібно спискам. `module` і
 * `category` — рядки, бо переліки належать іншим модулям (ADR-032).
 */
export interface TripItem {
  id: string;
  name: string;
  module: string;
  category: string;
  /** Статус запасу; у речей його немає — `null`. */
  status: Status | null;
}
