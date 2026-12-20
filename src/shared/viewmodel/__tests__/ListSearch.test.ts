import { describe, expect, it } from "vitest";
import type { ListSearchView, SearchRow } from "../../types/listSearch.ts";
import { ListSearch } from "../ListSearch.ts";

/** Рядки в порядку таблиці; тест міняє їх, як дані екрана. */
function createSearch(initial: readonly SearchRow[]): {
  search: ListSearch;
  view: () => ListSearchView;
  setRows: (next: readonly SearchRow[]) => void;
} {
  let rows = initial;
  const search = new ListSearch((): readonly SearchRow[] => rows);
  return {
    search,
    view: (): ListSearchView => search.view(rows),
    setRows: (next): void => {
      rows = next;
    },
  };
}

const rows: readonly SearchRow[] = [
  { id: "i1", name: "Порошок для посуду" },
  { id: "i2", name: "Мило" },
  { id: "i3", name: "Пральний порошок" },
];

describe("ListSearch", (): void => {
  it("спочатку згорнутий і порожній", (): void => {
    expect(createSearch(rows).view()).toEqual({
      expanded: false,
      query: "",
      matchIds: [],
      currentId: null,
      counter: null,
      noMatches: false,
    });
  });

  it("новий запит: поточний — перший збіг, лічильник від двох збігів", (): void => {
    const { search, view } = createSearch(rows);
    search.actions.open();
    search.actions.change("порош");
    expect(view()).toMatchObject({
      expanded: true,
      matchIds: ["i1", "i3"],
      currentId: "i1",
      counter: "1 з 2",
      noMatches: false,
    });
    search.actions.change("мило");
    expect(view()).toMatchObject({ matchIds: ["i2"], currentId: "i2", counter: null });
  });

  it("наступний і попередній збіг — по колу", (): void => {
    const { search, view } = createSearch(rows);
    search.actions.change("порошок");
    search.actions.next();
    expect(view()).toMatchObject({ currentId: "i3", counter: "2 з 2" });
    search.actions.next();
    expect(view()).toMatchObject({ currentId: "i1", counter: "1 з 2" });
    search.actions.previous();
    expect(view()).toMatchObject({ currentId: "i3", counter: "2 з 2" });
  });

  it("один збіг: наступний нічого не змінює", (): void => {
    const { search, view } = createSearch(rows);
    search.actions.change("мило");
    search.actions.next();
    expect(view()).toMatchObject({ matchIds: ["i2"], currentId: "i2", counter: null });
  });

  it("немає збігів: «Нічого не знайдено» без лічильника", (): void => {
    const { search, view } = createSearch(rows);
    search.actions.change("шампунь");
    expect(view()).toMatchObject({
      matchIds: [],
      currentId: null,
      counter: null,
      noMatches: true,
    });
  });

  it("поточний збіг не перескакує, коли перед ним з'явився інший", (): void => {
    const { search, view, setRows } = createSearch(rows);
    search.actions.change("порошок");
    setRows([{ id: "i0", name: "Ароматний порошок" }, ...rows]);
    expect(view()).toMatchObject({ currentId: "i1", counter: "2 з 3" });
    setRows(rows.slice(1));
    expect(view()).toMatchObject({ currentId: "i3", counter: null });
  });

  it("закриття очищає запит, знімає підсвітку й згортає поле", (): void => {
    const { search, view } = createSearch(rows);
    search.actions.open();
    search.actions.change("порошок");
    search.actions.close();
    expect(view()).toMatchObject({ expanded: false, query: "", matchIds: [], currentId: null });
  });

  it("втрата фокусу згортає лише порожнє поле", (): void => {
    const { search, view } = createSearch(rows);
    search.actions.open();
    search.actions.change("порошок");
    search.actions.blur();
    expect(view()).toMatchObject({ expanded: true, query: "порошок" });
    search.actions.change("  ");
    search.actions.blur();
    expect(view()).toMatchObject({ expanded: false, query: "" });
  });

  it("стан — у state для джерел viewmodel", (): void => {
    const { search } = createSearch(rows);
    const before = search.state.getState();
    search.actions.open();
    expect(search.state.getState()).not.toBe(before);
  });
});
