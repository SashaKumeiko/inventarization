import type { HouseholdErrorKind } from "../types/householdError.ts";

/** Вид помилки за кодом `FirestoreError.code`; SDK для цього не потрібен. */
export function errorKind(error: unknown): HouseholdErrorKind {
  const code = typeof error === "object" && error !== null && "code" in error ? error.code : null;
  if (code === "unavailable" || code === "deadline-exceeded") {
    return "network";
  }
  if (code === "permission-denied" || code === "not-found") {
    return "denied";
  }
  return "unknown";
}
