import { describe, expect, it } from "vitest";
import { uk } from "../../i18n/uk.ts";
import { itemNameError, validateItemFields, validateItemInput } from "../itemValidators.ts";

const input = {
  name: " Мило ",
  category: "bathroom",
  status: "low",
  priority: "necessary",
  quantity: "2,5",
} as const;

describe("validateItemInput", (): void => {
  it("нормалізує назву й кількість", (): void => {
    expect(validateItemInput(input, ["bathroom"], uk.stocks)).toEqual({
      ...input,
      name: "Мило",
      quantity: 2.5,
    });
  });

  it("повертає помилки полів і відхиляє невідому категорію", (): void => {
    expect(validateItemInput({ ...input, quantity: "-1" }, ["bathroom"], uk.stocks)).toBe(
      uk.itemEditor.quantityInvalid,
    );
    expect(validateItemInput({ ...input, name: " " }, ["bathroom"], uk.stocks)).toBe(
      uk.stocks.nameRequired,
    );
    expect(validateItemInput(input, ["kitchen"], uk.stocks)).toBeNull();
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
