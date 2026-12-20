import { describe, expect, it } from "vitest";
import { findMatches } from "../findMatches.ts";

const rows = [
  { id: "a", name: "Пральний порошок" },
  { id: "b", name: "Мило" },
  { id: "c", name: "Об’єднаний засіб" },
  { id: "d", name: "Порошок для посуду" },
];

describe("findMatches", (): void => {
  it("шукає входження в назву без урахування регістру", (): void => {
    expect(findMatches(rows, "ПОРОШ")).toEqual(["a", "d"]);
    expect(findMatches(rows, "мИл")).toEqual(["b"]);
  });

  it("вважає різні апострофи однаковими", (): void => {
    expect(findMatches(rows, "об'єд")).toEqual(["c"]);
    expect(findMatches(rows, "обʼєд")).toEqual(["c"]);
    expect(findMatches([{ id: "x", name: "Об'єм" }], "об’єм")).toEqual(["x"]);
  });

  it("ігнорує пробіли на краях запиту, але не всередині", (): void => {
    expect(findMatches(rows, "  мило ")).toEqual(["b"]);
    expect(findMatches(rows, "порошок для")).toEqual(["d"]);
    expect(findMatches(rows, "пральний  порошок")).toEqual([]);
  });

  it("порожній запит чи самі пробіли — без збігів", (): void => {
    expect(findMatches(rows, "")).toEqual([]);
    expect(findMatches(rows, "   ")).toEqual([]);
  });

  it("повертає збіги в порядку рядків", (): void => {
    expect(findMatches(rows.toReversed(), "порошок")).toEqual(["d", "a"]);
  });

  it("немає збігів — порожній список", (): void => {
    expect(findMatches(rows, "шампунь")).toEqual([]);
  });
});
