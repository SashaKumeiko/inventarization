import { describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { DEFAULT_CATEGORY_IDS } from "../defaultCategories.ts";
import { DEFAULT_SECTION_IDS } from "../defaultSections.ts";

describe("DEFAULT_CATEGORY_IDS", (): void => {
  it.each(DEFAULT_SECTION_IDS.stocks)(
    "кожна категорія розділу %s має підпис в uk.ts, зайвих підписів немає",
    (section): void => {
      expect(Object.keys(uk.categories[section])).toEqual([...DEFAULT_CATEGORY_IDS[section]]);
    },
  );
});
