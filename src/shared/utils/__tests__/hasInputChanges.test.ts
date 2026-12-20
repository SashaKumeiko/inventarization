import { describe, expect, it } from "vitest";
import { hasInputChanges } from "../hasInputChanges.ts";

const initial = {
  name: "Мило",
  category: "bathroom",
  status: "low",
  priority: "necessary",
  quantity: "2",
} as const;

describe("hasInputChanges", (): void => {
  it("без змін — false", (): void => {
    expect(hasInputChanges(initial, { ...initial })).toBe(false);
  });

  it("змінене поле — true, повернуте назад — знову false", (): void => {
    expect(hasInputChanges(initial, { ...initial, quantity: "3" })).toBe(true);
    expect(hasInputChanges(initial, { ...initial, priority: "desirable" })).toBe(true);
    expect(hasInputChanges(initial, { ...initial, quantity: "2" })).toBe(false);
  });
});
