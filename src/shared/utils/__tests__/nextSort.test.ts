import { describe, expect, it } from "vitest";
import { Column, SortDirection } from "../../consts/tableSort.ts";
import { nextSort } from "../nextSort.ts";

describe("nextSort", (): void => {
  it("новий стовпець — завжди за зростанням", (): void => {
    expect(
      nextSort({ sortBy: Column.Name, sortDirection: SortDirection.Descending }, Column.Category),
    ).toEqual({ sortBy: Column.Category, sortDirection: SortDirection.Ascending });
  });

  it("той самий стовпець перемикає напрямок між зростанням і спаданням", (): void => {
    const descending = nextSort(
      { sortBy: Column.Name, sortDirection: SortDirection.Ascending },
      Column.Name,
    );
    expect(descending).toEqual({ sortBy: Column.Name, sortDirection: SortDirection.Descending });
    expect(nextSort(descending, Column.Name)).toEqual({
      sortBy: Column.Name,
      sortDirection: SortDirection.Ascending,
    });
  });
});
