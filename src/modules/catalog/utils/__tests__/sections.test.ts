import { describe, expect, it } from "vitest";
import { INITIAL_CATALOG_STATE } from "../../consts/initialCatalogState.ts";
import { shownCategory } from "../categories.ts";
import { hasDefaultName, sectionPosition, shownSection, visibleSections } from "../sections.ts";

const { stocks } = INITIAL_CATALOG_STATE.sections;

describe("розділ позиції для показу", (): void => {
  it("відомий — сам, зокрема прихований", (): void => {
    const hidden = stocks.map((section): (typeof stocks)[number] => ({ ...section, hidden: true }));

    expect(shownSection(hidden, "chemicals")).toBe(hidden[1]);
  });

  it("на панелі — лише неприховані, у тому самому порядку", (): void => {
    const sections = stocks.map((section): (typeof stocks)[number] => ({
      ...section,
      hidden: section.id === "chemicals",
    }));

    expect(visibleSections(sections).map(({ id }): string => id)).toEqual([
      "groceries",
      "pharmacy",
    ]);
  });

  it.each(["Garage00000000000000", "constructor", ""])(
    "невідомий «%s» — «Інше» з коробкою, будь-яка категорія — «Інше»",
    (id): void => {
      const section = shownSection(stocks, id);

      expect(section).toMatchObject({ id, name: "Інше", icon: "package" });
      expect(shownCategory(section, "laundry")).toMatchObject({ name: "Інше", tone: "neutral" });
    },
  );

  it("місце — порядок переліку, невідомий — після всіх", (): void => {
    expect(
      ["groceries", "pharmacy", "unknown"].map((id): number => sectionPosition(stocks, id)),
    ).toEqual([0, 2, 3]);
  });

  it.each([
    { id: "chemicals", name: "Хімія", expected: true },
    { id: "chemicals", name: "Побут", expected: false },
    { id: "Garage00000000000000", name: "Хімія", expected: false },
  ])("типова назва: $id «$name» — $expected", ({ id, name, expected }): void => {
    expect(hasDefaultName({ id, name })).toBe(expected);
  });
});
