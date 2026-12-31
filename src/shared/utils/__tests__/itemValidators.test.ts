import { describe, expect, it } from "vitest";
import { uk } from "../../i18n/uk.ts";
import { itemNameError, validateItemFields } from "../itemValidators.ts";

const input = {
  name: " Мило ",
  category: "bathroom",
  status: "low",
  priority: "necessary",
  quantity: "2,5",
} as const;

describe("validateItemFields", (): void => {
  it("нормалізує назву й кількість", (): void => {
    expect(validateItemFields(input, uk.stocks)).toEqual({
      ...input,
      name: "Мило",
      quantity: 2.5,
    });
  });

  it("повертає помилки полів", (): void => {
    expect(validateItemFields({ ...input, quantity: "-1" }, uk.stocks)).toBe(
      uk.itemEditor.quantityInvalid,
    );
    expect(validateItemFields({ ...input, name: " " }, uk.stocks)).toBe(uk.stocks.nameRequired);
  });

  it("спершу перевіряє назву, потім кількість", (): void => {
    expect(validateItemFields({ ...input, name: " ", quantity: "-1" }, uk.stocks)).toBe(
      uk.stocks.nameRequired,
    );
    expect(validateItemFields({ ...input, name: "а".repeat(81), quantity: "-1" }, uk.stocks)).toBe(
      uk.stocks.nameTooLong,
    );
  });
});

describe("itemNameError", (): void => {
  it("вимагає назву не довшу за 80 символів", (): void => {
    expect(itemNameError("", uk.stocks)).toBe(uk.stocks.nameRequired);
    expect(itemNameError("а".repeat(81), uk.stocks)).toBe(uk.stocks.nameTooLong);
    expect(itemNameError("а".repeat(80), uk.stocks)).toBeNull();
  });
});
