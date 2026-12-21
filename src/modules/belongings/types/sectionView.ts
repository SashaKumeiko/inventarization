import type { TagTone } from "../../../shared/types/badgeTone.ts";
import type { ListSearchView } from "../../../shared/types/listSearch.ts";
import type { SortDirection } from "../../../shared/types/tableSort.ts";
import type { BelongingsSortColumn } from "./listSettings.ts";

/** Рядок таблиці розділу. */
export interface BelongingRow {
  id: string;
  name: string;
  categoryLabel: string;
  categoryTone: TagTone;
}

/** Знімок екрана розділу «Речей». */
export interface BelongingsSectionView {
  /** Адреса першого розділу, якщо в адресі екрана розділу немає чи він невідомий. */
  redirect: string | null;
  texts: {
    title: string;
    documentTitle: string;
    nameLabel: string;
    categoryLabel: string;
    loading: string;
    offline: string;
    empty: string;
    retry: string;
  };
  /** Речі розділу в порядку сортування. */
  rows: readonly BelongingRow[];
  content: "table" | "loading" | "offline" | "empty" | null;
  /** Пошук у шапці; `null` — таблиці немає, шукати нема де. */
  search: ListSearchView | null;
  loadError: string | null;
  sortBy: BelongingsSortColumn;
  sortDirection: SortDirection;
}
