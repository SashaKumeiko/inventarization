import type { ListSearchView } from "../../../shared/types/listSearch.ts";
import type { TagTone } from "../../../shared/types/badgeTone.ts";
import type { SortDirection } from "../../../shared/types/tableSort.ts";
import type { TripSortColumn } from "./listSettings.ts";

/** Рядок таблиці розділу: позиція запасів чи річ і її статус у вибраному списку. */
export interface TripSectionRow {
  id: string;
  name: string;
  categoryLabel: string;
  categoryTone: TagTone;
  /** «Беремо» — позиція у вибраному списку з будь-яким статусом («взяти» чи «у валізі»). */
  taking: boolean;
  statusLabel: string;
  /** Незмінна назва кнопки статусу для читача екрана; сам статус — `aria-pressed`. */
  toggleLabel: string;
  /** Позначка позиції запасів зі статусом «немає»; `null` — є запас або це річ. */
  outOfStock: string | null;
}

/** Список у вікні «Додати в списки»: лише активні (REQ-TRIP-13). */
export interface TripAddListOption {
  id: string;
  /** Назва списку; якщо позиція вже в ньому — з поясненням. */
  label: string;
  /** Позиція вже в цьому списку: галочка стоїть і не знімається, запис не змінюється. */
  inList: boolean;
  /** Галочка на початку: списки з позицією і вибраний список сторінки. */
  checked: boolean;
}

/** Вікно «Додати в списки» для однієї позиції. */
export interface TripAddView {
  itemId: string;
  title: string;
  lists: readonly TripAddListOption[];
  /** Є активний список без позиції: інакше додавати нікуди, поля кількості й «Готово» немає. */
  canAdd: boolean;
  /** Кількість на початку. */
  quantity: number;
}

/** Питання «Точно не беремо?» перед тим, як прибрати позицію з вибраного списку. */
export interface TripRemoveView {
  itemId: string;
  question: string;
}

/** Знімок розділу «Валізи» з позиціями запасів чи речей. */
export interface TripSectionView {
  texts: {
    title: string;
    nameLabel: string;
    categoryLabel: string;
    takeLabel: string;
    empty: string;
    openSource: string;
    addToLists: string;
    listsLabel: string;
    quantityLabel: string;
    noActiveLists: string;
    allInLists: string;
    done: string;
    cancel: string;
    removeTitle: string;
    remove: string;
  };
  rows: readonly TripSectionRow[];
  content: "table" | "empty";
  /** Пошук у шапці розділу; `null` — таблиці немає, шукати нема де. */
  search: ListSearchView | null;
  sortBy: TripSortColumn;
  sortDirection: SortDirection;
  /** Архівний список лише для перегляду: статуси неактивні (REQ-TRIP-13). */
  readOnly: boolean;
  /** Store відхилив останнє «Беремо» (списки щойно змінилися); `null` — ні. */
  refused: string | null;
  add: TripAddView | null;
  remove: TripRemoveView | null;
}
