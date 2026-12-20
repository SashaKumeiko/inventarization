import type { ItemFieldsValues } from "../../types/itemChanges.ts";
import type { ItemEditorView } from "../../types/itemEditor.ts";
import type { TagTone } from "../../types/badgeTone.ts";
import type { Status } from "../../types/status.ts";
import type { Priority } from "../../types/priority.ts";
import type { SortColumn, SortDirection } from "../../types/tableSort.ts";
import type { ListSearchView } from "../../types/listSearch.ts";

export interface InventoryListItem<Category extends string> {
  priority: Priority;
  id: string;
  name: string;
  status: Status;
  quantity: number | null;
  category: Category;
}

export interface InventoryColumnSettings {
  showPriority: boolean;
  showCategory: boolean;
  showQuantity: boolean;
}

export interface InventorySortSettings {
  sortBy: SortColumn;
  sortDirection: SortDirection;
}

export interface InventoryListSettings extends InventoryColumnSettings, InventorySortSettings {}

export interface InventoryTexts {
  title: string;
  documentTitle: string;
  namePlaceholder: string;
  add: string;
  addOpen: string;
  nameRequired: string;
  nameTooLong: string;
  addSucceeded: (name: string) => string;
  addSyncing: (name: string) => string;
  addQueued: (name: string) => string;
  addFailed: (name: string) => string;
  toggleStatus: (name: string, status: string, next: string) => string;
  statusFailed: (name: string) => string;
  loading: string;
  loadFailed: string;
  offlineMessage: string;
  retry: string;
  emptyMessage: string;
  addFirst: string;
  sort: string;
  nameLabel: string;
  statusLabel: string;
  quantityLabel: string;
  categoryLabel: string;
  settingsOpen: string;
  settingsTitle: string;
  settingsColumns: string;
  settingsDone: string;
}

export interface InventoryListConfig<Category extends string> {
  statuses: Record<Status, string>;
  categories: readonly Category[];
  /** Категорія нової позиції у формі додавання. */
  defaultCategory: Category;
  labels: Record<Category, string>;
  tones: Record<Category, TagTone>;
  texts: InventoryTexts;
}

export interface InventoryRow {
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

export interface InventoryListView<Category extends string> {
  texts: InventoryTexts;
  nameMaxLength: number;
  addDefaults: ItemFieldsValues<Category>;
  categories: readonly { value: Category; label: string }[];
  statuses: readonly { value: Status; label: string }[];
  priorities: readonly { value: Priority; label: string }[];
  rows: readonly InventoryRow[];
  content: "table" | "loading" | "offline" | "empty" | null;
  /** Пошук у шапці; `null` — таблиці немає, шукати нема де. */
  search: ListSearchView | null;
  loadError: string | null;
  adding: boolean;
  addSuccess: string | null;
  addError: string | null;
  statusError: string | null;
  editError: string | null;
  editor: ItemEditorView | null;
  settings: InventoryListSettings;
  canSort: boolean;
}
