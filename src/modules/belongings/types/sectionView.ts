import type { TagTone } from "../../../shared/types/badgeTone.ts";
import type { ListSearchView } from "../../../shared/types/listSearch.ts";
import type { SortDirection } from "../../../shared/types/tableSort.ts";
import type { BelongingInput } from "./belonging.ts";
import type { BelongingsSortColumn } from "./listSettings.ts";

/** Рядок таблиці розділу. */
export interface BelongingRow {
  id: string;
  name: string;
  categoryLabel: string;
  categoryTone: TagTone;
}

/** Варіант випадного списку категорій — лише видимі категорії розділу. */
export interface BelongingCategoryOption {
  value: string;
  label: string;
}

/**
 * Відкрита картка речі: значення полів або питання про видалення. `category` — категорія, яку річ
 * мала на момент відкриття, показана за поточним каталогом: невідома чи прихована — «Інше».
 */
export interface BelongingEditorView extends BelongingInput {
  id: string;
  /** Замість полів — підтвердження видалення. */
  confirmingDelete: boolean;
  deleteQuestion: string;
}

/** Знімок екрана розділу «Речей». */
export interface BelongingsSectionView {
  /**
   * Адреса першого видимого розділу, якщо в адресі розділу немає, він прихований чи невідомий.
   * `null` — і тоді, коли каталог ще може його визначити або видимих розділів немає.
   */
  redirect: string | null;
  texts: {
    title: string;
    documentTitle: string;
    nameLabel: string;
    categoryLabel: string;
    loading: string;
    offline: string;
    empty: string;
    noSections: string;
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
  content: "table" | "loading" | "offline" | "empty" | "noSections" | null;
  /** Пошук у шапці; `null` — таблиці немає, шукати нема де. */
  search: ListSearchView | null;
  loadError: string | null;
  sortBy: BelongingsSortColumn;
  sortDirection: SortDirection;
  nameMaxLength: number;
  /** Чи відомий розділ: без нього немає додавання. */
  hasSection: boolean;
  /** Видимі категорії розділу для форми й картки. */
  categories: readonly BelongingCategoryOption[];
  /** Категорія нової речі у формі додавання: перша в розділі. */
  defaultCategory: string;
  /** Категорія, яку форма додавання показує замість вибраної, коли ту прибрали з розділу. */
  otherCategory: string;
  /** Чекаємо, доки сервер підтвердить додавання. */
  adding: boolean;
  addSuccess: string | null;
  /** Сервер відмовився зберегти нову річ. */
  addError: string | null;
  /** Сервер відмовився зберегти зміни чи видалити річ. */
  editError: string | null;
  editor: BelongingEditorView | null;
}
