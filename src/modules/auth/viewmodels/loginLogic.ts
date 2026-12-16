import { uk } from "../../../shared/i18n/uk.ts";
import type { SignInError } from "../../../shared/models/signInError.ts";

/** Текст помилки входу або `null`, якщо помилки немає. */
export function signInErrorMessage(error: SignInError | null): string | null {
  return error ? uk.auth.signInErrors[error] : null;
}
