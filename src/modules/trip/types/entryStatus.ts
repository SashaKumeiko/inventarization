import type { TRIP_ENTRY_STATUSES } from "../consts/entryStatuses.ts";

/** `toTake` — «взяти», `packed` — «у валізі». */
export type TripEntryStatus = (typeof TRIP_ENTRY_STATUSES)[number];
