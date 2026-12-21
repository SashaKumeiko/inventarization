/**
 * Статуси позиції в списку валізи (REQ-TRIP-05, REQ-DATA-10): «взяти» і «у валізі». Запису немає —
 * «не беремо». Такий самий перелік — у `firestore.rules`.
 */
export const TRIP_ENTRY_STATUSES = ["toTake", "packed"] as const;
