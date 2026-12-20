import { describe, expect, it } from "vitest";
import { byName, byPriority, byStatus, compareText } from "../compareItems.ts";

describe("compareItems", (): void => {
  it("порівнює тексти за українським алфавітом", (): void => {
    expect(["їжа", "яблука", "гречка", "ґудзик"].toSorted(compareText)).toEqual([
      "гречка",
      "ґудзик",
      "їжа",
      "яблука",
    ]);
  });

  it("порівнює за назвою", (): void => {
    expect(byName({ name: "Мило" }, { name: "Сіль" })).toBeLessThan(0);
    expect(byName({ name: "Сіль" }, { name: "Сіль" })).toBe(0);
  });

  it("ставить «немає» перед «мало» і «є»", (): void => {
    const sorted = [{ status: "ok" }, { status: "urgent" }, { status: "low" }] as const;
    expect(sorted.toSorted(byStatus).map(({ status }): string => status)).toEqual([
      "urgent",
      "low",
      "ok",
    ]);
  });

  it("порівнює за пріоритетом у порядку PRIORITIES", (): void => {
    expect(byPriority({ priority: "necessary" }, { priority: "necessary" })).toBe(0);
    expect(byPriority({ priority: "necessary" }, { priority: "desirable" })).toBeLessThan(0);
    expect(byPriority({ priority: "desirable" }, { priority: "necessary" })).toBeGreaterThan(0);
  });
});
