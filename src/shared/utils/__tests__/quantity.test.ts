import { describe, expect, it } from "vitest";
import { changedItemFields } from "../changedItemFields.ts";
import { formatQuantity, parseQuantity } from "../quantity.ts";

describe("Кількість", (): void => {
  it("підтримує порожнє поле, нуль і дробові числа", (): void => {
    expect(parseQuantity("")).toBeNull();
    expect(parseQuantity("0")).toBe(0);
    expect(parseQuantity(" 0,5 ")).toBe(0.5);
    expect(parseQuantity("2.75")).toBe(2.75);
    expect(parseQuantity("-1")).toBeUndefined();
    expect(parseQuantity("abc")).toBeUndefined();
    expect(parseQuantity("1000000000")).toBe(1_000_000_000);
    expect(parseQuantity("1000000001")).toBeUndefined();
    expect(formatQuantity(0.5)).toBe("0,5");
    expect(formatQuantity(null)).toBe("—");
  });

  it("обнуляє задану кількість при переході в «Немає»", (): void => {
    const item = {
      name: "Мило",
      category: "bathroom",
      status: "low",
      priority: "necessary",
      quantity: 2.5,
    } as const;
    expect(changedItemFields(item, { ...item, status: "urgent", quantity: 5 })).toEqual({
      status: "urgent",
      quantity: 0,
    });
    expect(
      changedItemFields({ ...item, quantity: null }, { ...item, status: "urgent", quantity: null }),
    ).toEqual({
      status: "urgent",
    });
    expect(
      changedItemFields({ ...item, quantity: 0 }, { ...item, status: "urgent", quantity: 0 }),
    ).toEqual({
      status: "urgent",
      quantity: 0,
    });
  });
});
