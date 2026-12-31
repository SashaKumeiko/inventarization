import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import { formatQuantity, parseQuantity } from "../../../shared/utils/quantity.ts";
import { nextSort } from "../../../shared/utils/nextSort.ts";
import { createStore, type StoreApi } from "zustand/vanilla";
import { validateItemFields } from "../../../shared/utils/itemValidators.ts";
import { PRIORITY_NECESSARY } from "../../../shared/consts/priority.ts";
import { nextPriority } from "../../../shared/utils/nextPriority.ts";
import { byName, byPriority, byStatus } from "../../../shared/utils/compareItems.ts";
import type { ItemEditorInput, ItemEditorValues } from "../../../shared/types/itemChanges.ts";
import type { ItemEditorView } from "../../../shared/types/itemEditor.ts";
import { changedItemFields } from "../../../shared/utils/changedItemFields.ts";
import { createItemEditorView } from "../../../shared/utils/createItemEditorView.ts";
import type { Item } from "../../../shared/entities/item.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { RouterNavigation } from "../../../shared/types/router.ts";
import type { SortColumn } from "../../../shared/types/tableSort.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import { ListSearch } from "../../../shared/viewmodel/ListSearch.ts";
import type { ListSearchActions, ListSearchView } from "../../../shared/types/listSearch.ts";
import {
  type CatalogSection,
  type CatalogStore,
  categoryOptions,
  categoryPosition,
  chosenCategory,
  hasDefaultName,
  sectionIcon,
  sectionPosition,
  shownCategory,
  type ShownSection,
  shownSection,
  visibleSections,
} from "../../catalog/index.ts";
import type { ShoppingListSettingsStore } from "../stores/ShoppingListSettingsStore.ts";
import type { ShoppingStore } from "../stores/ShoppingStore.ts";
import type { ShoppingListSettings } from "../types/listSettings.ts";
import type { ShoppingRow } from "../types/shoppingRow.ts";

/** Розділ, куди веде порожній список, поки його видно. */
const CHEMICALS_SECTION_ID = "chemicals";

/** Стан мережі: його передає корінь композиції, бо модуль не імпортує `app/`. */
interface ConnectivitySource extends ViewSource {
  getState: () => { online: boolean };
}

export interface ShoppingListView {
  texts: typeof uk.shopping & typeof uk.itemTable;
  rows: readonly ShoppingRow[];
  /** Що стоїть на місці таблиці; `null` — нічого, бо є лише помилка завантаження. */
  content: "table" | "loading" | "offline" | "empty" | "filtered" | null;
  /** Пошук у шапці серед видимих рядків; `null` — таблиці немає. */
  search: ListSearchView | null;
  /** Кнопка порожнього списку: перейти до розділу запасів; `null` — видимих розділів немає. */
  openSection: string | null;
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

/** Екран «Список покупок»: позиції всіх модулів зі статусами «мало» і «немає». */
export class ShoppingListViewModel extends ViewModel<ShoppingListView> {
  private readonly store: ShoppingStore;
  private readonly settingsStore: ShoppingListSettingsStore;
  private readonly connectivity: ConnectivitySource;
  private readonly router: RouterNavigation;
  private readonly catalog: CatalogStore["state"];
  /** Адреса розділу запасів за його id: модуль не імпортує `stocks`. */
  private readonly sectionPath: (sectionId: string) => string;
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
    catalog: CatalogStore["state"],
    sectionPath: (sectionId: string) => string,
  ) {
    const selection = createStore<{ id: string | null; original: ItemEditorValues | null }>()(
      (): { id: string | null; original: ItemEditorValues | null } => ({
        id: null,
        original: null,
      }),
    );
    const search = new ListSearch((): readonly ShoppingRow[] => this.getSnapshot().rows);
    super([store.state, settingsStore.state, connectivity, catalog, selection, search.state]);
    this.listSearch = search;
    this.search = search.actions;
    this.selection = selection;
    this.store = store;
    this.settingsStore = settingsStore;
    this.connectivity = connectivity;
    this.router = router;
    this.catalog = catalog;
    this.sectionPath = sectionPath;
  }

  protected createView(): ShoppingListView {
    const { items, loading, awaitingServer, loadFailed, finishing, finishFailed, editFailed } =
      this.store.state.getState();
    const settings = this.activeSettings();
    const visibleItems = this.visibleItems(items, settings.onlyNecessary);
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
      editor: this.editor(items),
      editError: editFailed ? uk.itemEditor.failed : null,
      rows,
      content,
      search: content === "table" ? this.listSearch.view(rows) : null,
      openSection: this.openSectionLabel(),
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
    return items.toSorted(this.comparator(settings)).map((item): ShoppingRow => this.row(item));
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
      this.selection.setState({ id, original: item });
    }
  };

  readonly closeItem = (): void => {
    this.selection.setState({ id: null, original: null });
  };

  /**
   * Пише лише змінені поля (ADR-009); категорію — як картка «Запасів» (`chosenCategory`): якщо її
   * сховали, поки картка відкрита, решта полів записується, а категорія в базі лишається.
   */
  readonly saveItem = (input: ItemEditorInput): string | null => {
    const values = validateItemFields(input, uk.stocks);
    if (typeof values === "string") return values;
    const { original } = this.selection.getState();
    const item = this.selectedItem(this.store.state.getState().items);
    if (item && original) {
      const category = chosenCategory(this.section(item), original.category, values.category);
      this.store.updateItem(item.id, changedItemFields(original, { ...values, category }));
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

  /** Розділ позиції, зокрема прихований: у «Покупках» вона лишається (REQ-CAT-03). */
  private section({ module }: Item): ShownSection {
    return shownSection(this.catalog.getState().sections.stocks, module);
  }

  /**
   * Картка: лише видимі категорії розділу позиції. Категорія — з моменту відкриття, показана за
   * поточним каталогом: прихована чи невідома — «Інше», як у таблиці.
   */
  private editor(items: readonly Item[]): ItemEditorView | null {
    const { original } = this.selection.getState();
    const item = this.selectedItem(items);
    if (!item || !original) return null;
    const section = this.section(item);
    return createItemEditorView(
      { ...item, category: shownCategory(section, original.category).id },
      categoryOptions(section),
    );
  }

  /** Куди веде порожній список: до хімії, а якщо її сховано — до першого видимого розділу. */
  private sectionToOpen(): CatalogSection | undefined {
    const visible = visibleSections(this.catalog.getState().sections.stocks);
    return visible.find(({ id }): boolean => id === CHEMICALS_SECTION_ID) ?? visible[0];
  }

  private openSectionLabel(): string | null {
    const section = this.sectionToOpen();
    if (!section) return null;
    return section.id === CHEMICALS_SECTION_ID && hasDefaultName(section)
      ? uk.shopping.openChemicals
      : uk.shopping.openSection(section.name);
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

  readonly openSection = (): void => {
    const section = this.sectionToOpen();
    if (section) {
      void this.router.navigate(this.sectionPath(section.id));
    }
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
    this.settingsStore.update(nextSort(this.getSnapshot().settings, column));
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

  private row(item: Item): ShoppingRow {
    const { id, name, status, priority, inCart, shoppingQuantity } = item;
    const section = this.section(item);
    const category = shownCategory(section, item.category);
    return {
      id,
      name,
      inCart,
      module: { id: section.id, label: section.name, icon: sectionIcon(section.icon) },
      quantity: shoppingQuantity,
      quantityLabel: formatQuantity(shoppingQuantity),
      cartToggleLabel: uk.shopping.cartToggle(name),
      status,
      priority,
      statusLabel: uk.statuses[status],
      categoryLabel: category.name,
      categoryTone: category.tone,
    };
  }

  /**
   * За вибраним стовпцем у вибраному напрямку, далі завжди однаково: за статусом і назвою. Розділи й
   * категорії — у порядку каталогу (REQ-CAT-04): категорії — розділ за розділом, бо спільного
   * порядку в категорій різних розділів немає.
   */
  private comparator({
    sortBy,
    sortDirection,
  }: ShoppingListSettings): (a: Item, b: Item) => number {
    const { stocks } = this.catalog.getState().sections;
    const byModule = (a: Item, b: Item): number =>
      sectionPosition(stocks, a.module) - sectionPosition(stocks, b.module);
    const inSection = (item: Item): number => categoryPosition(this.section(item), item.category);
    const comparators: Record<SortColumn, (a: Item, b: Item) => number> = {
      [Column.Name]: byName,
      [Column.Status]: byStatus,
      [Column.Priority]: byPriority,
      [Column.Module]: byModule,
      [Column.Category]: (a, b): number => byModule(a, b) || inSection(a) - inSection(b),
    };
    const bySelected = comparators[sortBy];
    const sign = sortDirection === SortDirection.Descending ? -1 : 1;
    return (a, b): number => sign * bySelected(a, b) || byStatus(a, b) || byName(a, b);
  }
}
