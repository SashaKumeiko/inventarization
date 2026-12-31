import { describe, expect, it } from "vitest";
import { INITIAL_CATALOG_STATE } from "../../consts/initialCatalogState.ts";
import type { CatalogSection } from "../../entities/section.ts";
import { pickSection } from "../pickSection.ts";

/** Розділи «Запасів», з яких приховано `hiddenIds`. */
function stocks(...hiddenIds: string[]): readonly CatalogSection[] {
  return INITIAL_CATALOG_STATE.sections.stocks.map((section): CatalogSection => ({
    ...section,
    hidden: hiddenIds.includes(section.id),
  }));
}

describe("pickSection", (): void => {
  it.each([false, true])("видимий розділ — одразу, завантаження каталогу: %s", (loading): void => {
    const sections = stocks("groceries");

    expect(pickSection(sections, loading, "pharmacy")).toEqual({
      section: sections.find(({ id }): boolean => id === "pharmacy"),
      redirectId: null,
      placeholder: null,
    });
  });

  it.each([undefined, "", "unknown", "constructor"])(
    "адреса з розділом «%s»: каталог завантажується — чекає, завантажився — перший видимий",
    (id): void => {
      expect(pickSection(stocks("groceries"), true, id)).toEqual({
        section: undefined,
        redirectId: null,
        placeholder: "loading",
      });
      expect(pickSection(stocks("groceries"), false, id)).toEqual({
        section: undefined,
        redirectId: "chemicals",
        placeholder: null,
      });
    },
  );

  it.each([false, true])(
    "прихований — на перший видимий, завантаження каталогу: %s",
    (loading): void => {
      expect(pickSection(stocks("groceries"), loading, "groceries")).toEqual({
        section: undefined,
        redirectId: "chemicals",
        placeholder: null,
      });
    },
  );

  it.each([
    { loading: true, placeholder: "loading" },
    { loading: false, placeholder: "noSections" },
  ])("видимих немає, завантаження: $loading — $placeholder", ({ loading, placeholder }): void => {
    expect(pickSection(stocks("groceries", "chemicals", "pharmacy"), loading, "groceries")).toEqual(
      { section: undefined, redirectId: null, placeholder },
    );
  });
});
