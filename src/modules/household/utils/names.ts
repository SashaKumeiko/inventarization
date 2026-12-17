import { uk } from "../../../shared/i18n/uk.ts";
import { DISPLAY_NAME_MAX_LENGTH, HOUSEHOLD_NAME_MAX_LENGTH } from "../consts/names.ts";

/** Текст помилки для обрізаного імені чи назви або `null`; довжина — у символах, як `size()` правил. */
function nameError(
  name: string,
  maxLength: number,
  required: string,
  tooLong: string,
): string | null {
  if (!name) {
    return required;
  }
  return Array.from(name).length > maxLength ? tooLong : null;
}

/** Коротке ім'я з онбордингу й приєднання. */
export function displayNameError(name: string): string | null {
  return nameError(
    name,
    DISPLAY_NAME_MAX_LENGTH,
    uk.household.displayNameRequired,
    uk.household.displayNameTooLong,
  );
}

export function householdNameError(name: string): string | null {
  return nameError(
    name,
    HOUSEHOLD_NAME_MAX_LENGTH,
    uk.household.householdNameRequired,
    uk.household.householdNameTooLong,
  );
}
