import { describe, expect, it } from "vitest";
import { INITIAL_CATALOG_STATE } from "../../consts/initialCatalogState.ts";
import type { CatalogSection, Category } from "../../entities/section.ts";
import { shownCategory, visibleCategories } from "../categories.ts";

/** Розділ «Техніка» з прихованими гаджетами й перейменованим «Інше». */
function electronics(): CatalogSection {
  const section = INITIAL_CATALOG_STATE.sections.belongings.find(
    ({ id }): boolean => id === "electronics",
  );
  if (!section) {
    throw new Error("Розділу немає");
  }
  return {
    ...section,
    categories: section.categories.map((category): Category => ({
      ...category,
      hidden: category.id === "gadgets",
      name: category.id === "other" ? "Решта" : category.name,
    })),
  };
}

describe("категорії розділу для показу", (): void => {
  it("вибрати можна лише неприховані", (): void => {
    expect(visibleCategories(electronics()).map(({ id }): string => id)).toEqual([
      "chargers",
      "other",
    ]);
  });

  it.each([
    { id: "chargers", shown: "chargers" },
    { id: "gadgets", shown: "other" },
    { id: "unknown", shown: "other" },
  ])("категорія $id показується як $shown", ({ id, shown }): void => {
    expect(shownCategory(electronics(), id).id).toBe(shown);
  });

  it("невідома має назву й колір «Інше» розділу", (): void => {
    expect(shownCategory(electronics(), "unknown")).toMatchObject({
      name: "Решта",
      tone: "neutral",
    });
  });
});
