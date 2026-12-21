import { describe, expect, it } from "vitest";
import type { ListSearchView } from "../../types/listSearch.ts";
import { searchMatchProps } from "../searchMatchProps.ts";

const search: Pick<ListSearchView, "currentId" | "matchIds"> = {
  matchIds: ["a", "b"],
  currentId: "a",
};

describe("searchMatchProps", (): void => {
  it("поточний збіг має data-match='current' і aria-current='true'", (): void => {
    expect(searchMatchProps(search, "a")).toEqual({
      "data-match": "current",
      "aria-current": "true",
    });
  });

  it("інший збіг має data-match='other' без aria-current", (): void => {
    expect(searchMatchProps(search, "b")).toEqual({
      "data-match": "other",
      "aria-current": undefined,
    });
  });

  it("рядок без збігу або без пошуку не має атрибутів", (): void => {
    expect(searchMatchProps(search, "c")).toEqual({
      "data-match": undefined,
      "aria-current": undefined,
    });
    expect(searchMatchProps(null, "a")).toEqual({
      "data-match": undefined,
      "aria-current": undefined,
    });
  });
});
