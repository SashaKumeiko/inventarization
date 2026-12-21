import { Column, SortDirection } from "../../consts/tableSort.ts";
import { formatQuantity, parseQuantity } from "../../utils/quantity.ts";
import type { ItemEditorInput, ItemFieldsValues } from "../../types/itemChanges.ts";
import type { ItemEditorValues } from "../../types/itemChanges.ts";
import { changedItemFields } from "../../utils/changedItemFields.ts";
import { validateItemFields, validateItemInput } from "../../utils/itemValidators.ts";
import { createItemEditorView } from "../../utils/createItemEditorView.ts";
import { uk } from "../../i18n/uk.ts";
import { createStore, type StoreApi } from "zustand/vanilla";
import { ITEM_NAME_MAX_LENGTH, NEW_ITEM_QUANTITY } from "../../../shared/consts/item.ts";
import { PRIORITIES, PRIORITY_NECESSARY } from "../../consts/priority.ts";
import { nextPriority } from "../../utils/nextPriority.ts";
import { byName, byPriority, byStatus } from "../../utils/compareItems.ts";
import type { ColumnsSource, FrozenOrder, SettingsSource } from "../types/listInternals.ts";
import { STATUSES } from "../../../shared/consts/status.ts";
import type { Status } from "../../../shared/types/status.ts";
import type { Priority } from "../../types/priority.ts";
import type { SortColumn } from "../../../shared/types/tableSort.ts";
import { nextStatus } from "../../../shared/utils/nextStatus.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import { ListSearch } from "../../../shared/viewmodel/ListSearch.ts";
import { AddFeedback } from "../../../shared/viewmodel/AddFeedback.ts";
import type { ListSearchActions } from "../../../shared/types/listSearch.ts";
import type { InventoryStore } from "../stores/InventoryStore.ts";
import type {
  InventoryListConfig,
  InventoryListItem,
  InventoryListSettings,
  InventoryListView,
} from "../types/list.ts";

export interface InventoryConnectivity extends ViewSource {
  getState: () => { online: boolean };
}

/** Спільна логіка екранів запасів. Категорії та підписи передає модуль. */
export class InventoryListViewModel<
  Category extends string,
  Item extends InventoryListItem<Category>,
> extends ViewModel<InventoryListView<Category>> {
  private readonly store: Pick<
    InventoryStore<Item, Category>,
    "state" | "add" | "setStatus" | "retry" | "updateItem" | "deleteItem"
  >;
  private readonly settingsStore: SettingsSource;
  private readonly columnsStore: ColumnsSource;
  private readonly connectivity: InventoryConnectivity;
  private readonly config: InventoryListConfig<Category>;
  private readonly frozenOrder: StoreApi<FrozenOrder>;
  private readonly selection: StoreApi<{ id: string | null; original: ItemEditorValues | null }>;
  private readonly addFeedback: AddFeedback;
  /** Пошук за назвою в шапці: прокручує до збігу серед рядків у порядку таблиці. */
  private readonly listSearch: ListSearch;
  /** Дії пошуку для компонента. */
  readonly search: ListSearchActions;

  constructor(
    store: Pick<
      InventoryStore<Item, Category>,
      "state" | "add" | "setStatus" | "retry" | "updateItem" | "deleteItem"
    >,
    settingsStore: SettingsSource,
    columnsStore: ColumnsSource,
    connectivity: InventoryConnectivity,
    config: InventoryListConfig<Category>,
  ) {
    const frozenOrder = createStore<FrozenOrder>()((): FrozenOrder => ({ ids: [] }));
    const selection = createStore<{ id: string | null; original: ItemEditorValues | null }>()(
      (): { id: string | null; original: ItemEditorValues | null } => ({
        id: null,
        original: null,
      }),
    );
    const addFeedback = new AddFeedback();
    const search = new ListSearch(
      (): InventoryListView<Category>["rows"] => this.getSnapshot().rows,
    );
    super([
      store.state,
      settingsStore.state,
      columnsStore.state,
      connectivity,
      frozenOrder,
      selection,
      addFeedback.state,
      search.state,
    ]);
    this.listSearch = search;
    this.search = search.actions;
    this.selection = selection;
    this.addFeedback = addFeedback;
    this.store = store;
    this.settingsStore = settingsStore;
    this.columnsStore = columnsStore;
    this.connectivity = connectivity;
    this.config = config;
    this.frozenOrder = frozenOrder;
  }

  protected createView(): InventoryListView<Category> {
    const {
      items,
      loading,
      awaitingServer,
      loadFailed,
      rejectedName,
      rejectedStatusId,
      editFailed,
    } = this.store.state.getState();
    const settings = this.activeSettings();
    const compare = this.comparator(settings);
    const ordered = this.order(items, compare);
    const rejectedItem = items.find(({ id }): boolean => id === rejectedStatusId);
    const { online } = this.connectivity.getState();
    const failed = loadFailed && online;
    const offline = !online && (awaitingServer || loadFailed);
    const addFeedback = this.addFeedback.view(this.config.texts);
    const selected = items.find((item): boolean => item.id === this.selection.getState().id);
    const rows = ordered.map((item): InventoryListView<Category>["rows"][number] => this.row(item));
    const content = this.content(items.length > 0, failed, offline, loading);
    return {
      texts: this.config.texts,
      editor: selected ? createItemEditorView(selected, this.categoryOptions()) : null,
      editError: editFailed ? uk.itemEditor.failed : null,
      nameMaxLength: ITEM_NAME_MAX_LENGTH,
      addDefaults: this.addDefaults(),
      categories: this.categoryOptions(),
      statuses: STATUSES.map((value): { value: Status; label: string } => ({
        value,
        label: this.statusLabel(value),
      })),
      priorities: PRIORITIES.map((value): { value: Priority; label: string } => ({
        value,
        label: uk.priority[value],
      })),
      rows,
      content,
      search: content === "table" ? this.listSearch.view(rows) : null,
      loadError: failed ? this.config.texts.loadFailed : null,
      adding: addFeedback.adding,
      addSuccess: addFeedback.success,
      addError: rejectedName === null ? null : this.config.texts.addFailed(rejectedName),
      statusError: rejectedItem ? this.config.texts.statusFailed(rejectedItem.name) : null,
      settings,
      canSort: this.canSort(ordered, compare),
    };
  }

  /** Початкові значення форми додавання: статус «є» (Q-22), кількість 1, «необхідно». */
  private addDefaults(): ItemFieldsValues<Category> {
    return {
      category: this.config.defaultCategory,
      quantity: String(NEW_ITEM_QUANTITY),
      priority: PRIORITY_NECESSARY,
      status: "ok",
    };
  }

  private categoryOptions(): { value: Category; label: string }[] {
    return this.config.categories.map((value): { value: Category; label: string } => ({
      value,
      label: this.config.labels[value],
    }));
  }

  private row({
    id,
    name,
    status,
    priority,
    category,
    quantity,
  }: Item): InventoryListView<Category>["rows"][number] {
    return {
      id,
      name,
      status,
      priority,
      statusLabel: this.statusLabel(status),
      quantity,
      quantityLabel: formatQuantity(quantity),
      toggleLabel: this.config.texts.toggleStatus(
        name,
        this.statusLabel(status),
        this.statusLabel(nextStatus(status)),
      ),
      categoryLabel: this.config.labels[category],
      categoryTone: this.config.tones[category],
    };
  }

  private content(
    hasItems: boolean,
    failed: boolean,
    offline: boolean,
    loading: boolean,
  ): InventoryListView<Category>["content"] {
    if (hasItems) return "table";
    if (failed) return null;
    if (offline) return "offline";
    return loading ? "loading" : "empty";
  }

  private canSort(items: readonly Item[], compare: (a: Item, b: Item) => number): boolean {
    return items.some((item, index): boolean => {
      const previous = items[index - 1];
      return previous !== undefined && compare(previous, item) > 0;
    });
  }

  private statusLabel(status: Item["status"]): string {
    return this.config.statuses[status];
  }

  readonly add = async (input: ItemEditorInput<Category>): Promise<string | null> => {
    const item = validateItemFields(input, this.config.texts);
    if (typeof item === "string") {
      return item;
    }
    const saved = await this.addFeedback.track(
      item.name,
      this.store.add(item),
      this.connectivity.getState().online,
    );
    return saved ? null : this.config.texts.addFailed(item.name);
  };

  readonly clearAddFeedback = (): void => this.addFeedback.clear();

  readonly toggleStatus = (id: string): void => {
    const item = this.store.state.getState().items.find((known): boolean => known.id === id);
    if (item) {
      this.frozenOrder.setState({ ids: this.getSnapshot().rows.map((row): string => row.id) });
      this.store.setStatus(id, nextStatus(item.status));
    }
  };

  readonly togglePriority = (id: string): void => {
    const item = this.store.state.getState().items.find((known): boolean => known.id === id);
    if (item) {
      this.store.updateItem(id, { priority: nextPriority(item.priority) });
    }
  };

  readonly openItem = (id: string): void => {
    const item = this.store.state.getState().items.find((known): boolean => known.id === id);
    if (item) {
      this.selection.setState({
        id,
        original: {
          name: item.name,
          category: item.category,
          status: item.status,
          priority: item.priority,
          quantity: item.quantity,
        },
      });
    }
  };

  readonly closeItem = (): void => {
    this.selection.setState({ id: null, original: null });
  };

  readonly saveItem = (values: ItemEditorInput): string | null => {
    const item = this.store.state
      .getState()
      .items.find((known): boolean => known.id === this.selection.getState().id);
    const validated = validateItemInput(values, this.config.categories, this.config.texts);
    if (typeof validated === "string") return validated;
    if (!item || !validated) {
      this.closeItem();
      return null;
    }
    this.store.updateItem(
      item.id,
      changedItemFields(this.selection.getState().original ?? item, validated),
    );
    this.closeItem();
    return null;
  };

  readonly deleteItem = (): void => {
    const id = this.selection.getState().id;
    if (id) {
      this.store.deleteItem(id);
      this.closeItem();
    }
  };

  readonly retry = (): void => this.store.retry();

  readonly toggleCategory = (): void => {
    const { showCategory } = this.columnsStore.state.getState();
    const { sortBy } = this.settingsStore.state.getState();
    this.columnsStore.update({ showCategory: !showCategory });
    if (sortBy === Column.Category) {
      this.applySort();
    }
  };

  readonly toggleQuantity = (): void => {
    this.columnsStore.update({ showQuantity: !this.columnsStore.state.getState().showQuantity });
  };

  readonly togglePriorityColumn = (): void => {
    this.columnsStore.update({ showPriority: !this.columnsStore.state.getState().showPriority });
  };

  readonly saveQuantity = (id: string, value: string): string | null => {
    const quantity = parseQuantity(value);
    if (quantity === undefined) {
      return uk.itemEditor.quantityInvalid;
    }
    const item = this.store.state.getState().items.find((known): boolean => known.id === id);
    if (item && item.quantity !== quantity) {
      this.store.updateItem(id, { quantity });
    }
    return null;
  };

  readonly sortBy = (column: SortColumn): void => {
    const { sortBy, sortDirection } = this.getSnapshot().settings;
    this.settingsStore.update({
      sortBy: column,
      sortDirection:
        column === sortBy && sortDirection === SortDirection.Ascending
          ? SortDirection.Descending
          : SortDirection.Ascending,
    });
    this.applySort();
  };

  readonly applySort = (): void => {
    this.frozenOrder.setState({ ids: [] });
  };

  private activeSettings(): InventoryListSettings {
    const { showPriority, showCategory, showQuantity } = this.columnsStore.state.getState();
    const { sortBy, sortDirection } = this.settingsStore.state.getState();
    const settings: InventoryListSettings = {
      showPriority,
      showCategory,
      showQuantity,
      sortBy,
      sortDirection,
    };
    const hidden =
      (settings.sortBy === Column.Category && !settings.showCategory) ||
      (settings.sortBy === Column.Priority && !settings.showPriority);
    return hidden
      ? { ...settings, sortBy: Column.Status, sortDirection: SortDirection.Ascending }
      : settings;
  }

  private order(items: readonly Item[], compare: (a: Item, b: Item) => number): Item[] {
    const { ids } = this.frozenOrder.getState();
    const positions = new Map(ids.map((id, index): [string, number] => [id, index]));
    const position = ({ id }: Item): number => positions.get(id) ?? ids.length;
    return items.toSorted((a, b): number => position(a) - position(b) || compare(a, b));
  }

  private comparator({
    sortBy,
    sortDirection,
  }: InventoryListSettings): (a: Item, b: Item) => number {
    const byCategory = (a: Item, b: Item): number =>
      this.config.categories.indexOf(a.category) - this.config.categories.indexOf(b.category);
    const bySelected =
      sortBy === Column.Name
        ? byName
        : sortBy === Column.Category
          ? byCategory
          : sortBy === Column.Priority
            ? byPriority
            : byStatus;
    const sign = sortDirection === SortDirection.Descending ? -1 : 1;
    return (a, b): number => sign * bySelected(a, b) || byStatus(a, b) || byName(a, b);
  }
}
