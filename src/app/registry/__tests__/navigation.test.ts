import { List, Shirt } from "lucide-react";
import { describe, expect, it } from "vitest";
import { type CatalogSection, sectionIcon } from "../../../modules/catalog/index.ts";
import { buildNavItems, pageSections } from "../navigation.ts";
import type { PageId, NavEntry } from "../types.ts";

function entry(path: string, order: number, page: PageId = "stocks"): NavEntry {
  return { page, path, label: path, icon: List, order };
}

describe("buildNavItems", (): void => {
  it("впорядковує за order, за однакового order — у порядку переліку", (): void => {
    const items = buildNavItems([entry("/c", 20), entry("/b", 10), entry("/a", 10)]);

    expect(items.map((item): string => item.path)).toEqual(["/b", "/a", "/c"]);
  });

  it("ставить закріплений розділ першим незалежно від order", (): void => {
    const items = buildNavItems([
      entry("/b", 10),
      { ...entry("/pinned", 99), pinned: true },
      entry("/a", 5),
    ]);

    expect(items.map((item): string => item.path)).toEqual(["/pinned", "/a", "/b"]);
  });
});

const clothes: CatalogSection = {
  id: "clothes",
  page: "belongings",
  name: "Одяг",
  icon: "shirt",
  order: 0,
  hidden: false,
  categories: [],
};

describe("pageSections", (): void => {
  it("групує розділи модулів за сторінками; сторінки без розділів немає", (): void => {
    const sections = pageSections(
      [
        { id: "a", routes: [], nav: [entry("/s2", 20), entry("/b1", 1, "belongings")] },
        { id: "b", routes: [] },
        { id: "c", routes: [], nav: [entry("/s1", 10), entry("/b0", 0, "belongings")] },
      ],
      { stocks: [], belongings: [] },
    );

    const paths = (page: PageId): string[] | undefined =>
      sections.get(page)?.map((section): string => section.path);
    expect(paths("stocks")).toEqual(["/s1", "/s2"]);
    expect(paths("belongings")).toEqual(["/b0", "/b1"]);
    expect(sections.has("trip")).toBe(false);
  });

  it("розділи з каталогу модуль рахує з переданих розділів", (): void => {
    const sections = pageSections(
      [
        { id: "a", routes: [], nav: [entry("/s1", 10, "belongings")] },
        {
          id: "b",
          routes: [],
          nav: ({ belongings }): readonly NavEntry[] =>
            belongings.map(({ id, icon }): NavEntry => ({
              ...entry(id, 0, "belongings"),
              icon: sectionIcon(icon),
            })),
        },
      ],
      { stocks: [], belongings: [clothes] },
    );

    expect(sections.get("belongings")).toMatchObject([
      { path: "clothes", icon: Shirt },
      { path: "/s1" },
    ]);
  });
});
