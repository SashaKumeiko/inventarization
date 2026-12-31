import type { Status } from "./status.ts";

/** Колір мітки: лише відрізняє категорії. `neutral` — для категорії «Інше». */
export type TagTone = "blue" | "cyan" | "violet" | "pink" | "brown" | "indigo" | "plum" | "neutral";

/** Колір плашки: статус або мітка. */
export type BadgeTone = Status | TagTone;
