/** Алфавіт коду запрошення без схожих 0/O і 1/I (Q-11); той самий формат — у `firestore.rules`. */
export const INVITE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const INVITE_CODE_LENGTH = 8;

/** Поле коду приймає й пробіли («ABCD 2345»): їх прибирає нормалізація. */
export const INVITE_CODE_INPUT_MAX_LENGTH = 16;
