import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import { formatQuantity, parseQuantity } from "../../../shared/utils/quantity.ts";
import type { ItemEditorInput } from "../../../shared/types/itemChanges.ts";
import { createStore, type StoreApi } from "zustand/vanilla";
import { validateItemInput } from "../../../shared/utils/itemValidators.ts";
import { PRIORITY_NECESSARY } from "../../../shared/consts/priority.ts";
import { nextPriority } from "../../../shared/utils/nextPriority.ts";
import { comparePriority } from "../../../shared/utils/comparePriority.ts";
import type { ItemEditorValues } from "../../../shared/types/itemChanges.ts";
import type { ItemEditorView } from "../../../shared/types/itemEditor.ts";
import { changedItemFields } from "../../../shared/utils/changedItemFields.ts";
import { createItemEditorView } from "../../../shared/utils/createItemEditorView.ts";
import { STATUSES } from "../../../shared/consts/status.ts";
import type { Item } from "../../../shared/entities/item.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { TagTone } from "../../../shared/types/badgeTone.ts";
import type { RouterNavigation } from "../../../shared/types/router.ts";
import type { Status } from "../../../shared/types/status.ts";
import type { Priority } from "../../../shared/types/priority.ts";
import type { SortColumn } from "../../../shared/types/tableSort.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import { ListSearch } from "../../../shared/viewmodel/ListSearch.ts";
import type { ListSearchActions, ListSearchView } from "../../../shared/types/listSearch.ts";
import type { ShoppingListSettingsStore } from "../stores/ShoppingListSettingsStore.ts";
import type { ShoppingStore } from "../stores/ShoppingStore.ts";
import type { ShoppingListSettings } from "../types/listSettings.ts";

/** Стан мережі: його передає корінь композиції, бо модуль не імпортує `app/`. */
interface ConnectivitySource extends ViewSource {
  getState: () => { online: boolean };
}

interface ShoppingRow {
  module: Item["module"];
  moduleLabel: string;
  priority: Priority;
  id: string;
  name: string;
  status: Status;
  quantity: number | null;
  quantityLabel: string;
  statusLabel: string;
  categoryLabel: string;
  categoryTone: TagTone;
  inCart: boolean;
  cartToggleLabel: string;
}

export interface ShoppingListView {
  texts: typeof uk.shopping & typeof uk.itemTable;
  rows: readonly ShoppingRow[];
  /** Що стоїть на місці таблиці; `null` — нічого, бо є лише помилка завантаження. */
  content: "table" | "loading" | "offline" | "empty" | "filtered" | null;
  /** Пошук у шапці серед видимих рядків; `null` — таблиці немає. */
  search: ListSearchView | null;
  loadError: string | null;
  /** Лоадер у кнопці «Завершити покупки»: лише з мережею — офлайн відповіді сервера не буде. */
  finishing: boolean;
  finishError: string | null;
  editError: string | null;
  editor: ItemEditorView | null;
  cartCount: number;
  allMarked: boolean;
  markAllLabel: string;
  /** Вигляд таблиці, що діє зараз: без стовпця сортування — за статусом. */
  settings: ShoppingListSettings;
}

const collator = new Intl.Collator("uk");

/** Категорія за підписом: категорії різних модулів не мають спільного порядку. */
const byCategory = (a: ShoppingRow, b: ShoppingRow): number =>
  collator.compare(a.categoryLabel, b.categoryLabel);

const byName = (a: ShoppingRow, b: ShoppingRow): number => collator.compare(a.name, b.name);
const byModule = (a: ShoppingRow, b: ShoppingRow): number =>
  collator.compare(a.moduleLabel, b.moduleLabel);
const byPriority = (a: ShoppingRow, b: ShoppingRow): number =>
  comparePriority(a.priority, b.priority);

/** «Немає» зверху: у `STATUSES` порядок зворотний. */
const byStatus = (a: ShoppingRow, b: ShoppingRow): number =>
  STATUSES.indexOf(b.status) - STATUSES.indexOf(a.status);

/** Екран «Список покупок»: позиції всіх модулів зі статусами «мало» і «немає». */
export class ShoppingListViewModel extends ViewModel<ShoppingListView> {
  private readonly store: ShoppingStore;
  private readonly settingsStore: ShoppingListSettingsStore;
  private readonly connectivity: ConnectivitySource;
  private readonly router: RouterNavigation;
  /** Адреса екрана хімії: модуль не імпортує `app/` і модуль `chemicals`. */
  private readonly chemicalsPath: string;
  private readonly selection: StoreApi<{ id: string | null; original: ItemEditorValues | null }>;
  /** Пошук за назвою в шапці: прокручує до збігу серед видимих рядків у порядку таблиці. */
  private readonly listSearch: ListSearch;
  /** Дії пошуку для компонента. */
  readonly search: ListSearchActions;

  constructor(
    store: ShoppingStore,
    settingsStore: ShoppingListSettingsStore,
    connectivity: ConnectivitySource,
    router: RouterNavigation,
    chemicalsPath: string,
  ) {
    const selection = createStore<{ id: string | null; original: ItemEditorValues | null }>()(
      (): { id: string | null; original: ItemEditorValues | null } => ({
        id: null,
        original: null,
      }),
    );
    const search = new ListSearch((): readonly ShoppingRow[] => this.getSnapshot().rows);
    super([store.state, settingsStore.state, connectivity, selection, search.state]);
    this.listSearch = search;
    this.search = search.actions;
    this.selection = selection;
    this.store = store;
    this.settingsStore = settingsStore;
    this.connectivity = connectivity;
    this.router = router;
    this.chemicalsPath = chemicalsPath;
  }

  protected createView(): ShoppingListView {
    const { items, loading, awaitingServer, loadFailed, finishing, finishFailed, editFailed } =
      this.store.state.getState();
    const settings = this.activeSettings();
    const visibleItems = this.visibleItems(items, settings.onlyNecessary);
    const selected = this.selectedItem(items);
    const cartCount = items.filter((item): boolean => item.inCart).length;
    const allMarked = visibleItems.length > 0 && visibleItems.every((item): boolean => item.inCart);
    // Без мережі відповіді сервера не буде: замість лоадера чи помилки — пояснення.
    const { online } = this.connectivity.getState();
    const failed = loadFailed && online;
    const offline = !online && (awaitingServer || loadFailed);
    const rows = this.rows(visibleItems, settings);
    const content = this.content(items.length, visibleItems.length, failed, offline, loading);
    return {
      texts: { ...uk.shopping, ...uk.itemTable },
      editor: selected ? createItemEditorView(selected, this.categoryOptions(selected)) : null,
      editError: editFailed ? uk.itemEditor.failed : null,
      rows,
      content,
      search: content === "table" ? this.listSearch.view(rows) : null,
      loadError: failed ? uk.shopping.loadFailed : null,
      finishing: finishing && online,
      finishError: finishFailed ? uk.shopping.finishFailed : null,
      cartCount,
      allMarked,
      markAllLabel: allMarked ? uk.shopping.unmarkAll : uk.shopping.markAll,
      settings,
    };
  }

  private visibleItems(items: readonly Item[], onlyNecessary: boolean): readonly Item[] {
    return onlyNecessary
      ? items.filter((item): boolean => item.priority === PRIORITY_NECESSARY)
      : items;
  }

  private selectedItem(items: readonly Item[]): Item | undefined {
    const { id } = this.selection.getState();
    return items.find((item): boolean => item.id === id);
  }

  private rows(items: readonly Item[], settings: ShoppingListSettings): ShoppingRow[] {
    return items.map((item): ShoppingRow => this.row(item)).toSorted(this.comparator(settings));
  }

  private content(
    itemCount: number,
    visibleCount: number,
    failed: boolean,
    offline: boolean,
    loading: boolean,
  ): ShoppingListView["content"] {
    if (itemCount > 0) return visibleCount > 0 ? "table" : "filtered";
    if (failed) return null;
    if (offline) return "offline";
    return loading ? "loading" : "empty";
  }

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
    const categories = item ? this.categoryOptions(item).map(({ value }): string => value) : [];
    const validated = validateItemInput(values, categories, uk.chemicals);
    if (typeof validated === "string") return validated;
    if (item && validated) {
      this.store.updateItem(
        item.id,
        changedItemFields(this.selection.getState().original ?? item, validated),
      );
    }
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

  private categoryOptions(item: Item): { value: string; label: string }[] {
    return Object.entries(uk.categories[item.module]).map(
      ([value, label]): { value: string; label: string } => ({ value, label }),
    );
  }

  readonly retry = (): void => {
    this.store.retry();
  };

  readonly toggleCart = (id: string, inCart: boolean): void => {
    this.store.setInCart(id, inCart);
  };

  readonly finishShopping = (): void => {
    this.store.finishShopping();
  };

  readonly markAll = (): void => {
    const { allMarked, rows } = this.getSnapshot();
    for (const row of rows) {
      if (row.inCart === allMarked) {
        this.store.setInCart(row.id, !allMarked);
      }
    }
  };

  readonly toggleOnlyNecessary = (): void => {
    this.settingsStore.update({
      onlyNecessary: !this.settingsStore.state.getState().onlyNecessary,
    });
  };

  readonly openChemicals = (): void => {
    void this.router.navigate(this.chemicalsPath);
  };

  readonly toggleStatusColumn = (): void => {
    this.settingsStore.update({ showStatus: !this.settingsStore.state.getState().showStatus });
  };

  readonly toggleCategoryColumn = (): void => {
    this.settingsStore.update({ showCategory: !this.settingsStore.state.getState().showCategory });
  };

  readonly toggleQuantityColumn = (): void => {
    this.settingsStore.update({ showQuantity: !this.settingsStore.state.getState().showQuantity });
  };

  readonly togglePriorityColumn = (): void => {
    this.settingsStore.update({ showPriority: !this.settingsStore.state.getState().showPriority });
  };

  readonly toggleModuleColumn = (): void => {
    this.settingsStore.update({ showModule: !this.settingsStore.state.getState().showModule });
  };

  readonly saveQuantity = (id: string, value: string): string | null => {
    const quantity = parseQuantity(value);
    if (quantity === undefined) {
      return uk.itemEditor.quantityInvalid;
    }
    const item = this.store.state.getState().items.find((known): boolean => known.id === id);
    if (item && item.shoppingQuantity !== (quantity ?? 0)) {
      const shoppingQuantity = quantity ?? 0;
      this.store.updateItem(id, { shoppingQuantity, inCart: shoppingQuantity > 0 });
    }
    return null;
  };

  /** Інший стовпець — у типовому напрямку, той самий — у зворотному. */
  readonly sortBy = (column: SortColumn): void => {
    const { sortBy, sortDirection } = this.getSnapshot().settings;
    this.settingsStore.update({
      sortBy: column,
      sortDirection:
        column === sortBy && sortDirection === SortDirection.Ascending
          ? SortDirection.Descending
          : SortDirection.Ascending,
    });
  };

  /** Схований стовпець сортування — за статусом, але вибір не забувається. */
  private activeSettings(): ShoppingListSettings {
    const settings = this.settingsStore.state.getState();
    const hidden =
      (settings.sortBy === Column.Status && !settings.showStatus) ||
      (settings.sortBy === Column.Module && !settings.showModule) ||
      (settings.sortBy === Column.Priority && !settings.showPriority) ||
      (settings.sortBy === Column.Category && !settings.showCategory);
    return hidden
      ? { ...settings, sortBy: Column.Status, sortDirection: SortDirection.Ascending }
      : settings;
  }

  private row({
    id,
    name,
    status,
    priority,
    module,
    category,
    inCart,
    shoppingQuantity,
  }: Item): ShoppingRow {
    const labels: Partial<Record<string, string>> = uk.categories[module];
    return {
      id,
      name,
      inCart,
      module,
      moduleLabel: uk.nav[module],
      quantity: shoppingQuantity,
      quantityLabel: formatQuantity(shoppingQuantity),
      cartToggleLabel: uk.shopping.cartToggle(name),
      status,
      priority,
      statusLabel: uk.statuses[status],
      categoryLabel: labels[category] ?? uk.shopping.unknownCategory,
      // Кольори категорій належать модулям; список покупок їх не знає.
      categoryTone: "neutral",
    };
  }

  /** За вибраним стовпцем у вибраному напрямку, далі завжди однаково: за статусом і назвою. */
  private comparator({
    sortBy,
    sortDirection,
  }: ShoppingListSettings): (a: ShoppingRow, b: ShoppingRow) => number {
    const bySelected =
      sortBy === Column.Name
        ? byName
        : sortBy === Column.Category
          ? byCategory
          : sortBy === Column.Module
            ? byModule
            : sortBy === Column.Priority
              ? byPriority
              : byStatus;
    const sign = sortDirection === SortDirection.Descending ? -1 : 1;
    return (a, b): number => sign * bySelected(a, b) || byStatus(a, b) || byName(a, b);
  }
}
