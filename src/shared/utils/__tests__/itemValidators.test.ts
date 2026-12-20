import { describe, expect, it } from "vitest";
import { uk } from "../../i18n/uk.ts";
import { validateItemInput } from "../itemValidators.ts";

const input = {
  name: " Мило ",
  category: "bathroom",
  status: "low",
  priority: "necessary",
  quantity: "2,5",
} as const;

describe("validateItemInput", (): void => {
  it("нормалізує назву й кількість", (): void => {
    expect(validateItemInput(input, ["bathroom"], uk.chemicals)).toEqual({
      ...input,
      name: "Мило",
      quantity: 2.5,
    });
  });

  it("повертає помилки полів і відхиляє невідому категорію", (): void => {
    expect(validateItemInput({ ...input, quantity: "-1" }, ["bathroom"], uk.chemicals)).toBe(
      uk.itemEditor.quantityInvalid,
    );
    expect(validateItemInput({ ...input, name: " " }, ["bathroom"], uk.chemicals)).toBe(
      uk.chemicals.nameRequired,
    );
    expect(validateItemInput(input, ["kitchen"], uk.chemicals)).toBeNull();
  });
});
