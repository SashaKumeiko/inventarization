import type { ItemFieldsValues } from "../../../shared/types/itemChanges.ts";
import type { ItemEditorView } from "../../../shared/types/itemEditor.ts";
import type { TagTone } from "../../../shared/types/badgeTone.ts";
import type { Status } from "../../../shared/types/status.ts";
import type { Priority } from "../../../shared/types/priority.ts";
import type { SortColumn, SortDirection } from "../../../shared/types/tableSort.ts";
import type { ListSearchView } from "../../../shared/types/listSearch.ts";

export interface StocksColumnSettings {
  showPriority: boolean;
  showCategory: boolean;
  showQuantity: boolean;
}

export interface StocksListSettings extends StocksColumnSettings {
  sortBy: SortColumn;
  sortDirection: SortDirection;
}

/** Тексти, які читають компоненти. */
export interface StocksTexts {
  title: string;
  documentTitle: string;
  namePlaceholder: string;
  add: string;
  addOpen: string;
  loading: string;
  offlineMessage: string;
  retry: string;
  /** Чому таблиці немає: розділ порожній або всі розділи приховано. */
  emptyMessage: string;
  addFirst: string;
  sort: string;
  nameLabel: string;
  statusLabel: string;
  categoryLabel: string;
  settingsOpen: string;
  settingsTitle: string;
  settingsColumns: string;
  settingsDone: string;
}

export interface StockRow {
  priority: Priority;
  id: string;
  quantity: number | null;
  quantityLabel: string;
  name: string;
  status: Status;
  statusLabel: string;
  toggleLabel: string;
  categoryLabel: string;
  categoryTone: TagTone;
}

export interface StocksSectionView {
  /**
   * Адреса першого видимого розділу, якщо в адресі розділу немає, він прихований чи невідомий.
   * `null` — і тоді, коли каталог ще може його визначити або видимих розділів немає.
   */
  redirect: string | null;
  /** Чи відомий розділ: без нього немає ні додавання, ні налаштувань таблиці. */
  hasSection: boolean;
  texts: StocksTexts;
  nameMaxLength: number;
  addDefaults: ItemFieldsValues;
  /** Категорія, яку форма додавання показує замість вибраної, коли ту прибрали з розділу. */
  otherCategory: string;
  categories: readonly { value: string; label: string }[];
  statuses: readonly { value: Status; label: string }[];
  priorities: readonly { value: Priority; label: string }[];
  rows: readonly StockRow[];
  content: "table" | "loading" | "offline" | "empty" | "noSections" | null;
  /** Пошук у шапці; `null` — таблиці немає, шукати нема де. */
  search: ListSearchView | null;
  loadError: string | null;
  adding: boolean;
  addSuccess: string | null;
  addError: string | null;
  statusError: string | null;
  editError: string | null;
  editor: ItemEditorView | null;
  settings: StocksListSettings;
  canSort: boolean;
}
