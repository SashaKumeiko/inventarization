import type { SignInError } from "../../../shared/models/signInError.ts";

/** Код Firebase → доменний код; `null` — користувач сам скасував вхід. */
const byFirebaseCode = new Map<string, SignInError | null>([
  ["auth/redirect-cancelled-by-user", null],
  ["auth/user-cancelled", null],
  ["auth/network-request-failed", "network"],
  ["auth/timeout", "network"],
  ["auth/web-storage-unsupported", "storageUnavailable"],
  ["auth/unauthorized-domain", "configuration"],
  ["auth/operation-not-allowed", "configuration"],
]);

/**
 * Помилка Firebase Auth (`FirebaseError` з полем `code`) → доменний код; невідома — `unknown`,
 * скасування входу користувачем — `null`.
 */
export function toSignInError(error: unknown): SignInError | null {
  const code = typeof error === "object" && error !== null && "code" in error ? error.code : null;
  if (typeof code === "string" && byFirebaseCode.has(code)) {
    return byFirebaseCode.get(code) ?? null;
  }
  return "unknown";
}
