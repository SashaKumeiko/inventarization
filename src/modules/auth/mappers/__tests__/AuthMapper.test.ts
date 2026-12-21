import { describe, expect, it } from "vitest";
import { AuthMapper } from "../AuthMapper.ts";

const mapper = new AuthMapper();

/** Як FirebaseError: Error з полем `code`. */
function firebaseError(code: string): Error & {
  code: string;
} {
  return Object.assign(new Error(code), { code });
}

describe("AuthMapper.toEntity", (): void => {
  it("копіює поля користувача в простий об'єкт без решти полів Firebase User", (): void => {
    const user = {
      uid: "u1",
      email: "olia@example.com",
      displayName: "Оля",
      getIdToken: (): string => "",
    };
    // toStrictEqual відрізняє простий об'єкт від об'єкта з зайвими полями.
    expect(mapper.toEntity(user)).toStrictEqual({
      uid: "u1",
      email: "olia@example.com",
      displayName: "Оля",
    });
  });
});

describe("AuthMapper.toSignInError", (): void => {
  it.each([
    ["auth/redirect-cancelled-by-user", null],
    ["auth/user-cancelled", null],
    ["auth/network-request-failed", "network"],
    ["auth/timeout", "network"],
    ["auth/web-storage-unsupported", "storageUnavailable"],
    ["auth/unauthorized-domain", "configuration"],
    ["auth/operation-not-allowed", "configuration"],
  ])("%s → %s", (code, expected): void => {
    expect(mapper.toSignInError(firebaseError(code))).toBe(expected);
  });

  it("невідомий код, помилка без коду чи не-об'єкт → unknown", (): void => {
    expect(mapper.toSignInError(firebaseError("auth/internal-error"))).toBe("unknown");
    expect(mapper.toSignInError(new Error("boom"))).toBe("unknown");
    expect(mapper.toSignInError("boom")).toBe("unknown");
    expect(mapper.toSignInError(null)).toBe("unknown");
  });
});

describe("AuthMapper.isSessionInvalid", (): void => {
  it("мережа, невідомий код, помилка без коду чи не-об'єкт — сесія не недійсна", (): void => {
    expect(mapper.isSessionInvalid(firebaseError("auth/network-request-failed"))).toBe(false);
    expect(mapper.isSessionInvalid(firebaseError("auth/internal-error"))).toBe(false);
    expect(mapper.isSessionInvalid(new Error("auth/user-disabled"))).toBe(false);
    expect(mapper.isSessionInvalid(null)).toBe(false);
  });
});
