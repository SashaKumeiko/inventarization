import type { Status } from "./status.ts";

/** Колір мітки: лише відрізняє категорії. */
export type TagTone = "blue" | "cyan" | "violet" | "pink" | "neutral";

/** Колір плашки: статус або мітка. */
export type BadgeTone = Status | TagTone;
