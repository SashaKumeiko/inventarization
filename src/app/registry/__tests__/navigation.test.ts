import { List } from "lucide-react";
import { describe, expect, it } from "vitest";
import { buildNavItems } from "../navigation.ts";
import type { NavEntry } from "../types.ts";

function entry(path: string, order: number): NavEntry {
  return { path, label: path, icon: List, order };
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
