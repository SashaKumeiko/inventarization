import { describe, expect, it } from "vitest";
import type { Category } from "../../entities/section.ts";
import type { CategoryTone } from "../../types/catalog.ts";
import { defaultCategories } from "../defaults.ts";
import { newCategoryPlace } from "../newCategory.ts";

const category = (tone: CategoryTone, order: number, hidden = false): Category => ({
  id: `c${order}`,
  sectionId: "s1",
  name: "Категорія",
  tone,
  order,
  hidden,
});
const other: Category = { ...category("neutral", 10), id: "other" };
const tone = (...tones: CategoryTone[]): CategoryTone =>
  newCategoryPlace({
    categories: [...tones.map((value, order): Category => category(value, order)), other],
  }).tone;

describe("newCategoryPlace: колір", (): void => {
  it("перша категорія власного розділу — blue, друга — вже не blue", (): void => {
    expect(tone()).toBe("blue");
    expect(tone("blue")).toBe("cyan");
  });

  it("найрідший, а не лише перший незайнятий", (): void => {
    expect(tone("blue", "cyan", "violet", "pink", "brown", "indigo", "plum", "blue")).toBe("cyan");
  });

  it("за рівності пропускає колір останньої категорії перед «Інше»", (): void => {
    expect(tone("cyan", "violet", "pink", "brown", "indigo", "plum", "blue")).toBe("cyan");
  });

  it("єдиний найрідший береться, навіть якщо він в останньої категорії", (): void => {
    const twice = ["cyan", "violet", "pink", "brown", "indigo", "plum"] as const;
    expect(tone(...twice, ...twice, "blue")).toBe("blue");
  });

  it("«Інше» й приховані категорії в доборі участі не беруть", (): void => {
    expect(
      newCategoryPlace({
        categories: [category("blue", 0, true), { ...other, tone: "cyan" }],
      }).tone,
    ).toBe("blue");
  });

  it("у вбудованому розділі — перший з кольорів, яких там немає", (): void => {
    expect(newCategoryPlace({ categories: defaultCategories("chemicals") }).tone).toBe("brown");
  });
});

describe("newCategoryPlace: місце", (): void => {
  it("між останньою видимою категорією й «Інше»", (): void => {
    expect(
      newCategoryPlace({ categories: [category("blue", 2), category("blue", 9, true), other] })
        .order,
    ).toBe(6);
  });

  it("у розділі лише з «Інше» — перед ним", (): void => {
    expect(newCategoryPlace({ categories: [other] }).order).toBe(9);
  });

  it.each([10, 12])(
    "немає проміжного значення (остання — %d) — після останньої: «Інше» останнє за будь-якого порядку",
    (order): void => {
      expect(newCategoryPlace({ categories: [category("blue", order), other] }).order).toBe(
        order + 1,
      );
    },
  );
});
