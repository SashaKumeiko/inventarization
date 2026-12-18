import type { Status } from "../../../shared/types/status.ts";

/** Статуси позицій, які треба купити: «мало» і «немає» (REQ-SHOP-01). */
export const SHOPPING_STATUSES: readonly Status[] = ["low", "urgent"];
