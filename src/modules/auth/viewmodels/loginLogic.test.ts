import { describe, expect, it } from "vitest";
import { uk } from "../../../shared/i18n/uk.ts";
import { signInErrorMessage } from "./loginLogic.ts";

describe("signInErrorMessage", () => {
  it("без помилки тексту немає", () => {
    expect(signInErrorMessage(null)).toBeNull();
  });

  it("код помилки → текст українською", () => {
    expect(signInErrorMessage("network")).toBe(uk.auth.signInErrors.network);
  });
});
