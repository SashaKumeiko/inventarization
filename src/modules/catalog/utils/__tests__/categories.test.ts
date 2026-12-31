import { describe, expect, it } from "vitest";
import { INITIAL_CATALOG_STATE } from "../../consts/initialCatalogState.ts";
import type { CatalogSection, Category } from "../../entities/section.ts";
import {
  categoryOptions,
  categoryPosition,
  chosenCategory,
  isOffered,
  shownCategory,
  visibleCategories,
} from "../categories.ts";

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

  it("варіанти списку — видимі категорії з підписами; решту вибрати не можна", (): void => {
    expect(categoryOptions(electronics())).toEqual([
      { value: "chargers", label: "Зарядки й кабелі" },
      { value: "other", label: "Решта" },
    ]);
    expect(
      ["chargers", "gadgets", "unknown"].map((id): boolean => isOffered(electronics(), id)),
    ).toEqual([true, false, false]);
  });

  it("місце — порядок розділу; прихована й невідома — разом з «Інше»", (): void => {
    expect(
      ["chargers", "other", "gadgets", "unknown"].map((id): number =>
        categoryPosition(electronics(), id),
      ),
    ).toEqual([0, 2, 2, 2]);
  });

  it("розділ без «Інше»: невідома й прихована категорії — після всіх, а не першими", (): void => {
    const section = electronics();
    const withoutOther = {
      ...section,
      categories: section.categories.filter(({ id }): boolean => id !== "other"),
    };

    expect(
      ["chargers", "gadgets", "unknown"].map((id): number => categoryPosition(withoutOther, id)),
    ).toEqual([0, 2, 2]);
  });

  it.each([
    { id: "chargers", shown: "chargers" },
    { id: "gadgets", shown: "other" },
    { id: "unknown", shown: "other" },
  ])("категорія $id показується як $shown", ({ id, shown }): void => {
    expect(shownCategory(electronics(), id).id).toBe(shown);
  });

  it.each([
    { current: "chargers", chosen: "other", saved: "other", why: "видиму вибрано" },
    { current: "chargers", chosen: "gadgets", saved: "chargers", why: "вибрану сховано" },
    {
      current: "gadgets",
      chosen: "other",
      saved: "gadgets",
      why: "«Інше» вже показано замість неї",
    },
    { current: "gadgets", chosen: "chargers", saved: "chargers", why: "видиму замість схованої" },
  ])("запис: $current → $chosen дає $saved: $why", ({ current, chosen, saved }): void => {
    expect(chosenCategory(electronics(), current, chosen)).toBe(saved);
  });

  it("невідома має назву й колір «Інше» розділу", (): void => {
    expect(shownCategory(electronics(), "unknown")).toMatchObject({
      name: "Решта",
      tone: "neutral",
    });
  });
});
