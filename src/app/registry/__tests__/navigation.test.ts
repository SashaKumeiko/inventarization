import { List } from "lucide-react";
import { describe, expect, it } from "vitest";
import { buildNavItems } from "../navigation.ts";
import type { NavEntry } from "../types.ts";

function entry(path: string, order: number): NavEntry {
  return { path, label: path, icon: List, order };
}

describe("buildNavItems", () => {
  it("впорядковує за order, за однакового order — у порядку переліку", () => {
    const items = buildNavItems([entry("/c", 20), entry("/b", 10), entry("/a", 10)]);

    expect(items.map((item) => item.path)).toEqual(["/b", "/a", "/c"]);
  });
});
