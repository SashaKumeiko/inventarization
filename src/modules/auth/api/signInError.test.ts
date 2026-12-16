import { describe, expect, it } from "vitest";
import { toSignInError } from "./signInError.ts";

/** Як FirebaseError: Error з полем `code`. */
function firebaseError(code: string) {
  return Object.assign(new Error(code), { code });
}

describe("toSignInError", () => {
  it.each([
    ["auth/redirect-cancelled-by-user", null],
    ["auth/user-cancelled", null],
    ["auth/network-request-failed", "network"],
    ["auth/timeout", "network"],
    ["auth/web-storage-unsupported", "storageUnavailable"],
    ["auth/unauthorized-domain", "configuration"],
    ["auth/operation-not-allowed", "configuration"],
  ])("%s → %s", (code, expected) => {
    expect(toSignInError(firebaseError(code))).toBe(expected);
  });

  it("невідомий код, код з прототипу об'єкта, помилка без коду чи не-об'єкт → unknown", () => {
    expect(toSignInError(firebaseError("auth/internal-error"))).toBe("unknown");
    expect(toSignInError(firebaseError("toString"))).toBe("unknown");
    expect(toSignInError(new Error("boom"))).toBe("unknown");
    expect(toSignInError("boom")).toBe("unknown");
    expect(toSignInError(null)).toBe("unknown");
  });
});
