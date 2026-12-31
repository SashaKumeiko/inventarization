import { createStore, type StoreApi } from "zustand/vanilla";
import { ITEM_NAME_MAX_LENGTH, NEW_ITEM_QUANTITY } from "../../../shared/consts/item.ts";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "../../../shared/consts/itemFieldOptions.ts";
import { PRIORITY_NECESSARY } from "../../../shared/consts/priority.ts";
import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import type { Item } from "../../../shared/entities/item.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { SortSettingsStore } from "../../../shared/store/SortSettingsStore.ts";
import type {
  ItemEditorInput,
  ItemEditorValues,
  ItemFieldsValues,
} from "../../../shared/types/itemChanges.ts";
import type { ListSearchActions } from "../../../shared/types/listSearch.ts";
import type { SortColumn } from "../../../shared/types/tableSort.ts";
import { changedItemFields } from "../../../shared/utils/changedItemFields.ts";
import { byName, byPriority, byStatus } from "../../../shared/utils/compareItems.ts";
import { createItemEditorView } from "../../../shared/utils/createItemEditorView.ts";
import { validateItemFields } from "../../../shared/utils/itemValidators.ts";
import { nextPriority } from "../../../shared/utils/nextPriority.ts";
import { nextSort } from "../../../shared/utils/nextSort.ts";
import { nextStatus } from "../../../shared/utils/nextStatus.ts";
import { formatQuantity, parseQuantity } from "../../../shared/utils/quantity.ts";
import { AddFeedback } from "../../../shared/viewmodel/AddFeedback.ts";
import { ListSearch } from "../../../shared/viewmodel/ListSearch.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import {
  type CatalogSection,
  type CatalogStore,
  categoryOptions,
  categoryPosition,
  chosenCategory,
  hasDefaultName,
  isOffered,
  OTHER_CATEGORY_ID,
  type PickedSection,
  pickSection,
  shownCategory,
} from "../../catalog/index.ts";
import { NO_FAILURES } from "../consts/initialStocksState.ts";
import type { StocksColumnsStore } from "../stores/StocksColumnsStore.ts";
import type { StocksStore } from "../stores/StocksStore.ts";
import type {
  StockRow,
  StocksListSettings,
  StocksSectionView,
  StocksTexts,
} from "../types/sectionView.ts";
import { stockSectionPath } from "../utils/sectionPath.ts";

interface Connectivity extends ViewSource {
  getState: () => { online: boolean };
}

/** Те, що залежить від позицій і категорій розділу. */
type SectionPart = Pick<StocksSectionView, "rows" | "categories" | "editor" | "canSort">;

const WITHOUT_SECTION: SectionPart = { rows: [], categories: [], editor: null, canSort: false };

/** Порядок рядків, застиглий після першого дотику до статусу. */
interface FrozenOrder {
  ids: readonly string[];
}

/**
 * Відкрита картка: значення на момент відкриття — з ними порівнюються зміни (ADR-009). Категорія —
 * як у базі; показану за поточним каталогом рахує знімок.
 */
interface Selection {
  id: string | null;
  original: ItemEditorValues | null;
}

type StocksSource = Pick<
  StocksStore,
  "state" | "add" | "setStatus" | "retry" | "updateItem" | "deleteItem"
>;
type SortSource = Pick<SortSettingsStore<SortColumn>, "state" | "update">;
type ColumnsSource = Pick<StocksColumnsStore, "state" | "update">;

/**
 * Екран розділу сторінки «Запаси» (ADR-040): позиції одного розділу зі спільного store. Розділ — параметр
 * адреси: новий розділ — новий екземпляр, тож порядок рядків, пошук і форма починаються спочатку.
 */
export class StocksSectionViewModel extends ViewModel<StocksSectionView, [section: string]> {
  private readonly store: StocksSource;
  private readonly sortSettings: SortSource;
  private readonly columnsStore: ColumnsSource;
  private readonly connectivity: Connectivity;
  private readonly catalog: CatalogStore["state"];
  /** Id розділу з адреси; порожній — в адресі розділу немає. */
  private readonly sectionId: string;
  private readonly frozenOrder: StoreApi<FrozenOrder>;
  private readonly selection: StoreApi<Selection>;
  private readonly addFeedback: AddFeedback;
  /** Пошук за назвою в шапці: прокручує до збігу серед рядків у порядку таблиці. */
  private readonly listSearch: ListSearch;
  /** Дії пошуку для компонента. */
  readonly search: ListSearchActions;

  /** `sortSettings` — сортування саме цього розділу, `columnsStore` — стовпці, спільні для всіх. */
  constructor(
    store: StocksSource,
    sortSettings: SortSource,
    columnsStore: ColumnsSource,
    connectivity: Connectivity,
    catalog: CatalogStore["state"],
    sectionId: string,
  ) {
    const frozenOrder = createStore<FrozenOrder>()((): FrozenOrder => ({ ids: [] }));
    const selection = createStore<Selection>()((): Selection => ({ id: null, original: null }));
    const addFeedback = new AddFeedback();
    const search = new ListSearch((): readonly StockRow[] => this.getSnapshot().rows);
    super([
      store.state,
      sortSettings.state,
      columnsStore.state,
      connectivity,
      catalog,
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
    this.sortSettings = sortSettings;
    this.columnsStore = columnsStore;
    this.connectivity = connectivity;
    this.catalog = catalog;
    this.sectionId = sectionId;
    this.frozenOrder = frozenOrder;
  }

  protected createView(): StocksSectionView {
    const { section, redirectId, placeholder } = this.pick();
    const { items, loading, awaitingServer, loadFailed, failures } = this.store.state.getState();
    const { rejectedName, rejectedStatusId, editFailed } =
      (section && failures[section.id]) ?? NO_FAILURES;
    const settings = this.activeSettings();
    const { rows, categories, editor, canSort } = section
      ? this.sectionPart(section, items, settings)
      : WITHOUT_SECTION;
    const rejectedRow = rows.find(({ id }): boolean => id === rejectedStatusId);
    const { online } = this.connectivity.getState();
    const hasItems = rows.length > 0;
    // Сервер ще мовчить, а позиції розділу вже видно з кешу — це не помилка.
    const failed = loadFailed && online && !(hasItems && loading);
    const offline = !online && (awaitingServer || loadFailed);
    const content = section ? this.content(hasItems, failed, offline, loading) : placeholder;
    const addFeedback = this.addFeedback.view(uk.stocks);
    return {
      redirect: redirectId === null ? null : stockSectionPath(redirectId),
      hasSection: section !== undefined,
      texts: this.texts(section),
      editor,
      editError: editFailed ? uk.itemEditor.failed : null,
      nameMaxLength: ITEM_NAME_MAX_LENGTH,
      addDefaults: this.addDefaults(categories[0]?.value ?? OTHER_CATEGORY_ID),
      otherCategory: OTHER_CATEGORY_ID,
      categories,
      statuses: STATUS_OPTIONS,
      priorities: PRIORITY_OPTIONS,
      rows,
      content,
      search: content === "table" ? this.listSearch.view(rows) : null,
      loadError: section && failed ? uk.stocks.loadFailed : null,
      adding: addFeedback.adding,
      addSuccess: addFeedback.success,
      addError: rejectedName === null ? null : uk.stocks.addFailed(rejectedName),
      statusError: rejectedRow ? uk.stocks.statusFailed(rejectedRow.name) : null,
      settings,
      canSort,
    };
  }

  private pick(): PickedSection {
    const { sections, loading } = this.catalog.getState();
    return pickSection(sections.stocks, loading, this.sectionId);
  }

  private sectionPart(
    section: CatalogSection,
    items: readonly Item[],
    settings: StocksListSettings,
  ): SectionPart {
    const compare = this.comparator(section, settings);
    const ordered = this.order(
      items.filter((item): boolean => item.module === section.id),
      compare,
    );
    const categories = categoryOptions(section);
    const { id: selectedId, original } = this.selection.getState();
    const selected = ordered.find(({ id }): boolean => id === selectedId);
    return {
      rows: ordered.map((item): StockRow => this.row(section, item)),
      categories,
      editor:
        selected && original
          ? createItemEditorView(
              { ...selected, category: shownCategory(section, original.category).id },
              categories,
            )
          : null,
      canSort: this.canSort(ordered, compare),
    };
  }

  private texts(section: CatalogSection | undefined): StocksTexts {
    const { title, emptyMessage } = section
      ? this.sectionTexts(section)
      : { title: uk.menu.stocks, emptyMessage: uk.stocks.noSections };
    return {
      title,
      documentTitle: uk.stocks.documentTitle(title),
      emptyMessage,
      namePlaceholder: uk.stocks.namePlaceholder,
      add: uk.stocks.add,
      addOpen: uk.stocks.addOpen,
      addFirst: uk.stocks.addFirst,
      loading: uk.stocks.loading,
      offlineMessage: uk.stocks.offlineMessage,
      retry: uk.stocks.retry,
      sort: uk.stocks.sort,
      nameLabel: uk.itemTable.nameLabel,
      statusLabel: uk.itemTable.statusLabel,
      categoryLabel: uk.itemTable.categoryLabel,
      settingsOpen: uk.itemTable.settingsOpen,
      settingsTitle: uk.itemTable.settingsTitle,
      settingsColumns: uk.itemTable.settingsColumns,
      settingsDone: uk.itemTable.settingsDone,
    };
  }

  /**
   * Заголовок і порожній стан — з назвою розділу в каталозі. Вбудований, поки його не
   * перейменовано, має власні тексти: вони називають розділ інакше («Побутова хімія» — «Хімія» на
   * панелі), тож новій назві суперечили б.
   */
  private sectionTexts(section: CatalogSection): Pick<StocksTexts, "title" | "emptyMessage"> {
    const builtIn: Partial<Record<string, Pick<StocksTexts, "title" | "emptyMessage">>> =
      uk.stocks.sections;
    return (
      (hasDefaultName(section) ? builtIn[section.id] : undefined) ?? {
        title: section.name,
        emptyMessage: uk.stocks.emptyMessage(section.name),
      }
    );
  }

  /** Початкові значення форми додавання: статус «є» (Q-22), кількість 1, «необхідно». */
  private addDefaults(category: string): ItemFieldsValues {
    return {
      category,
      quantity: String(NEW_ITEM_QUANTITY),
      priority: PRIORITY_NECESSARY,
      status: "ok",
    };
  }

  private row(
    section: CatalogSection,
    { id, name, status, priority, category, quantity }: Item,
  ): StockRow {
    const shown = shownCategory(section, category);
    return {
      id,
      name,
      status,
      priority,
      statusLabel: uk.statuses[status],
      quantity,
      quantityLabel: formatQuantity(quantity),
      toggleLabel: uk.stocks.toggleStatus(
        name,
        uk.statuses[status],
        uk.statuses[nextStatus(status)],
      ),
      categoryLabel: shown.name,
      categoryTone: shown.tone,
    };
  }

  private content(
    hasItems: boolean,
    failed: boolean,
    offline: boolean,
    loading: boolean,
  ): StocksSectionView["content"] {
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

  readonly add = async (input: ItemEditorInput): Promise<string | null> => {
    const item = validateItemFields(input, uk.stocks);
    if (typeof item === "string") {
      return item;
    }
    const { section } = this.pick();
    // Форма пропонує лише видимі категорії розділу, тож інтерфейс сюди не доходить: це лише захист
    // запису.
    if (!section || !isOffered(section, item.category)) {
      return uk.stocks.addFailed(item.name);
    }
    const saved = await this.addFeedback.track(
      item.name,
      this.store.add({ ...item, module: section.id }),
      this.connectivity.getState().online,
    );
    return saved ? null : uk.stocks.addFailed(item.name);
  };

  readonly clearAddFeedback = (): void => this.addFeedback.clear();

  readonly toggleStatus = (id: string): void => {
    const item = this.find(id);
    if (item) {
      this.frozenOrder.setState({ ids: this.getSnapshot().rows.map((row): string => row.id) });
      this.store.setStatus(id, nextStatus(item.status));
    }
  };

  readonly togglePriority = (id: string): void => {
    const item = this.find(id);
    if (item) {
      this.store.updateItem(id, { priority: nextPriority(item.priority) });
    }
  };

  readonly openItem = (id: string): void => {
    const original = this.find(id);
    if (original) {
      this.selection.setState({ id, original });
    }
  };

  readonly closeItem = (): void => {
    this.selection.setState({ id: null, original: null });
  };

  /**
   * Пише лише змінені поля (ADR-009). Категорія — лише видима в розділі й не та, яку вже показано:
   * якщо її сховали, поки картка відкрита, решта полів записується, а категорія в базі лишається.
   */
  readonly saveItem = (input: ItemEditorInput): string | null => {
    const values = validateItemFields(input, uk.stocks);
    if (typeof values === "string") return values;
    const { id, original } = this.selection.getState();
    const { section } = this.pick();
    if (section && id !== null && original && this.find(id)) {
      const category = chosenCategory(section, original.category, values.category);
      this.store.updateItem(id, changedItemFields(original, { ...values, category }));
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

  readonly retry = (): void => this.store.retry();

  readonly toggleCategory = (): void => {
    const { showCategory } = this.columnsStore.state.getState();
    const { sortBy } = this.sortSettings.state.getState();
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
    const item = this.find(id);
    if (item && item.quantity !== quantity) {
      this.store.updateItem(id, { quantity });
    }
    return null;
  };

  readonly sortBy = (column: SortColumn): void => {
    this.sortSettings.update(nextSort(this.getSnapshot().settings, column));
    this.applySort();
  };

  readonly applySort = (): void => {
    this.frozenOrder.setState({ ids: [] });
  };

  private find(id: string): Item | undefined {
    return this.store.state.getState().items.find((item): boolean => item.id === id);
  }

  private activeSettings(): StocksListSettings {
    const settings: StocksListSettings = {
      ...this.columnsStore.state.getState(),
      ...this.sortSettings.state.getState(),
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

  /** Категорії — у порядку розділу, невідома — разом з «Інше». */
  private comparator(
    section: CatalogSection,
    { sortBy, sortDirection }: StocksListSettings,
  ): (a: Item, b: Item) => number {
    const comparators: Record<SortColumn, (a: Item, b: Item) => number> = {
      [Column.Name]: byName,
      [Column.Status]: byStatus,
      [Column.Category]: (a, b): number =>
        categoryPosition(section, a.category) - categoryPosition(section, b.category),
      [Column.Priority]: byPriority,
      // Стовпця розділу в запасах немає, він лише в «Покупках».
      [Column.Module]: byStatus,
    };
    const bySelected = comparators[sortBy];
    const sign = sortDirection === SortDirection.Descending ? -1 : 1;
    return (a, b): number => sign * bySelected(a, b) || byStatus(a, b) || byName(a, b);
  }
}
