import type { AuthUser } from "../../../shared/entities/authUser.ts";
import type { SignInError } from "../types/signInError.ts";
import type { AuthUserDto } from "../dto/authUser.ts";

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
 * Коди Firebase, з якими сесія більше не дійсна і треба увійти знову (AUTH-06): refresh token
 * не приймає сервер (користувача видалено, емулятор перезапущено без облікових записів),
 * користувача вимкнено чи токен відкликано. Мережеві помилки сюди не входять.
 */
const invalidSessionCodes = new Set([
  "auth/invalid-refresh-token",
  "auth/user-token-expired",
  "auth/user-disabled",
  "auth/user-not-found",
  "auth/invalid-user-token",
]);

function firebaseCode(error: unknown): unknown {
  return typeof error === "object" && error !== null && "code" in error ? error.code : null;
}

/** Дані Firebase Auth → доменні типи (ADR-027). Без стану: store отримує один екземпляр. */
export class AuthMapper {
  /** Простий об'єкт замість екземпляра Firebase `User`: решта застосунку не бачить SDK. */
  toEntity(user: AuthUserDto): AuthUser {
    return { uid: user.uid, email: user.email, displayName: user.displayName };
  }

  /**
   * Помилка Firebase Auth (`FirebaseError` з полем `code`) → доменний код; невідома — `unknown`,
   * скасування входу користувачем — `null`.
   */
  toSignInError(error: unknown): SignInError | null {
    const code = firebaseCode(error);
    if (typeof code === "string" && byFirebaseCode.has(code)) {
      return byFirebaseCode.get(code) ?? null;
    }
    return "unknown";
  }

  /** Помилка перевірки сесії означає, що сесія недійсна; мережа й невідомі помилки — ні. */
  isSessionInvalid(error: unknown): boolean {
    const code = firebaseCode(error);
    return typeof code === "string" && invalidSessionCodes.has(code);
  }
}
