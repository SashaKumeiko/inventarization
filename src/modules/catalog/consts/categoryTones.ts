import type { TagTone } from "../../../shared/types/badgeTone.ts";

/** Кольори плашки категорії, які можна записати (REQ-DATA-13); `neutral` — лише для «Інше». Такий самий перелік — у `firestore.rules`. */
export const CATEGORY_TONES = [
  "blue",
  "cyan",
  "violet",
  "pink",
  "brown",
  "indigo",
  "plum",
  "neutral",
] as const satisfies readonly TagTone[];

/** Колір «Інше». */
export const OTHER_CATEGORY_TONE = "neutral";
