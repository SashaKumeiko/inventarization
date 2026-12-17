export const INVITE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Перетворює випадкові байти на код; довжина алфавіту 32, тому відсікання рівномірне. */
export function generateInviteCode(randomBytes: Uint8Array): string {
  if (randomBytes.length !== 8) {
    throw new Error("Для коду запрошення потрібно рівно 8 випадкових байтів.");
  }
  return Array.from(randomBytes, (byte) => INVITE_CODE_ALPHABET[byte & 31]).join("");
}

/** Криптографічне джерело випадковості для нового коду запрошення. */
export function createInviteCode(): string {
  return generateInviteCode(crypto.getRandomValues(new Uint8Array(8)));
}
