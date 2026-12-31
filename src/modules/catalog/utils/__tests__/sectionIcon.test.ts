import { Package, SprayCan } from "lucide-react";
import { describe, expect, it } from "vitest";
import { SECTION_ICON_MAX_LENGTH } from "../../consts/limits.ts";
import { SECTION_ICONS } from "../../consts/sectionIcons.ts";
import { sectionIcon } from "../sectionIcon.ts";

describe("sectionIcon", (): void => {
  it("іконка за ключем, а для невідомого ключа — запасна", (): void => {
    expect(sectionIcon("spray-can")).toBe(SprayCan);
    expect(sectionIcon("rocket")).toBe(Package);
    expect(sectionIcon("constructor")).toBe(Package);
  });

  it("ключі набору вміщаються в межу, яку перевіряють правила", (): void => {
    expect(
      Object.keys(SECTION_ICONS).filter((key): boolean => key.length > SECTION_ICON_MAX_LENGTH),
    ).toEqual([]);
  });
});
