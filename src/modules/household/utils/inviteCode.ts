import { INVITE_CODE_ALPHABET, INVITE_CODE_LENGTH } from "../consts/inviteCode.ts";

/** Перетворює випадкові байти на код; довжина алфавіту 32, тому відсікання рівномірне. */
export function generateInviteCode(randomBytes: Uint8Array): string {
  if (randomBytes.length !== INVITE_CODE_LENGTH) {
    throw new Error("Для коду запрошення потрібно рівно 8 випадкових байтів.");
  }
  return Array.from(randomBytes, (byte): string => INVITE_CODE_ALPHABET[byte & 31]).join("");
}

/** Криптографічне джерело випадковості для нового коду запрошення. */
export function createInviteCode(): string {
  return generateInviteCode(crypto.getRandomValues(new Uint8Array(INVITE_CODE_LENGTH)));
}

/** Введений код у вигляді id запрошення: без пробілів, великими літерами. */
export function normalizeInviteCode(code: string): string {
  return code.replace(/\s/g, "").toUpperCase();
}

/** Чи має нормалізований код потрібну довжину й лише символи алфавіту. */
export function isInviteCode(code: string): boolean {
  return (
    code.length === INVITE_CODE_LENGTH &&
    Array.from(code).every((character): boolean => INVITE_CODE_ALPHABET.includes(character))
  );
}
