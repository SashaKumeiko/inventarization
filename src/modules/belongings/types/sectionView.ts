import type { TagTone } from "../../../shared/types/badgeTone.ts";
import type { ListSearchView } from "../../../shared/types/listSearch.ts";
import type { SortDirection } from "../../../shared/types/tableSort.ts";
import type { BelongingInput } from "./belonging.ts";
import type { BelongingsSortColumn } from "./listSettings.ts";
import type { BelongingCategory } from "./sections.ts";

/** Рядок таблиці розділу. */
export interface BelongingRow {
  id: string;
  name: string;
  categoryLabel: string;
  categoryTone: TagTone;
}

/** Варіант випадного списку категорій — лише категорії розділу (Q-23). */
export interface BelongingCategoryOption {
  value: BelongingCategory;
  label: string;
}

/** Відкрита картка речі: значення полів або питання про видалення. */
export interface BelongingEditorView extends BelongingInput {
  id: string;
  /** Замість полів — підтвердження видалення. */
  confirmingDelete: boolean;
  deleteQuestion: string;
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
    namePlaceholder: string;
    add: string;
    addOpen: string;
    addFirst: string;
    editorTitle: string;
    save: string;
    delete: string;
    cancel: string;
    confirmDelete: string;
  };
  /** Речі розділу в порядку сортування. */
  rows: readonly BelongingRow[];
  content: "table" | "loading" | "offline" | "empty" | null;
  /** Пошук у шапці; `null` — таблиці немає, шукати нема де. */
  search: ListSearchView | null;
  loadError: string | null;
  sortBy: BelongingsSortColumn;
  sortDirection: SortDirection;
  nameMaxLength: number;
  /** Категорії розділу для форми й картки. */
  categories: readonly BelongingCategoryOption[];
  /** Категорія нової речі у формі додавання: перша в розділі. */
  defaultCategory: BelongingCategory;
  /** Чекаємо, доки сервер підтвердить додавання. */
  adding: boolean;
  addSuccess: string | null;
  /** Сервер відмовився зберегти нову річ. */
  addError: string | null;
  /** Сервер відмовився зберегти зміни чи видалити річ. */
  editError: string | null;
  editor: BelongingEditorView | null;
}
