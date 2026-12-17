import { describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { CHEMICAL_CATEGORIES } from "../categories.ts";

describe("CHEMICAL_CATEGORIES", () => {
  it("кожна категорія має підпис в uk.ts, зайвих підписів немає", () => {
    expect(Object.keys(uk.chemicals.categories)).toEqual([...CHEMICAL_CATEGORIES]);
  });
});
