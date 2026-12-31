import { createStore, type StoreApi } from "zustand/vanilla";
import { ITEM_NAME_MAX_LENGTH } from "../../../shared/consts/item.ts";
import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import { nextSort } from "../../../shared/utils/nextSort.ts";
import type { ListSearchActions } from "../../../shared/types/listSearch.ts";
import { byName } from "../../../shared/utils/compareItems.ts";
import { itemNameError } from "../../../shared/utils/itemValidators.ts";
import { AddFeedback } from "../../../shared/viewmodel/AddFeedback.ts";
import { ListSearch } from "../../../shared/viewmodel/ListSearch.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import {
  type CatalogSection,
  type CatalogStore,
  OTHER_CATEGORY_ID,
  shownCategory,
  visibleCategories,
} from "../../catalog/index.ts";
import type { Belonging } from "../entities/belonging.ts";
import type { BelongingsListSettingsStore } from "../stores/BelongingsListSettingsStore.ts";
import type { BelongingsStore } from "../stores/BelongingsStore.ts";
import type { BelongingChanges, BelongingInput } from "../types/belonging.ts";
import type { BelongingsSortColumn, BelongingsSortSettings } from "../types/listSettings.ts";
import type {
  BelongingCategoryOption,
  BelongingEditorView,
  BelongingRow,
  BelongingsSectionView,
} from "../types/sectionView.ts";
import { belongingSectionPath } from "../utils/sectionPath.ts";

interface Connectivity extends ViewSource {
  getState: () => { online: boolean };
}

/** Відкрита картка: річ на момент відкриття — з нею порівнюються зміни (ADR-009). */
interface Selection {
  original: Belonging | null;
  confirmingDelete: boolean;
}

const CLOSED: Selection = { original: null, confirmingDelete: false };

/**
 * Екран розділу сторінки «Речі»: речі одного розділу зі спільного store, сортування заголовками
 * стовпців (назва, категорія) і пошук за назвою в шапці (REQ-BEL-04, BEL-02); швидке додавання,
 * картка з назвою й категорією та видалення з підтвердженням (REQ-BEL-02, REQ-BEL-03, BEL-03).
 * Розділ, його назва й категорії — з каталогу, тож змінюються й на відкритому екрані (ADR-039);
 * форма й картка пропонують і приймають лише видимі категорії. Розділ — параметр адреси: новий
 * розділ — новий екземпляр, тож пошук і форма починаються спочатку.
 */
export class BelongingsSectionViewModel extends ViewModel<
  BelongingsSectionView,
  [section: string | undefined]
> {
  private readonly store: Pick<
    BelongingsStore,
    "state" | "retry" | "add" | "updateItem" | "deleteItem"
  >;
  private readonly settings: Pick<BelongingsListSettingsStore, "state" | "update">;
  private readonly connectivity: Connectivity;
  private readonly catalog: CatalogStore["state"];
  /** Id розділу з адреси. */
  private readonly sectionId: string | undefined;
  private readonly listSearch: ListSearch;
  private readonly addFeedback: AddFeedback;
  private readonly selection: StoreApi<Selection>;
  /** Дії пошуку для компонента. */
  readonly search: ListSearchActions;

  constructor(
    store: Pick<BelongingsStore, "state" | "retry" | "add" | "updateItem" | "deleteItem">,
    settings: Pick<BelongingsListSettingsStore, "state" | "update">,
    connectivity: Connectivity,
    catalog: CatalogStore["state"],
    sectionId: string | undefined,
  ) {
    const search = new ListSearch((): readonly BelongingRow[] => this.getSnapshot().rows);
    const addFeedback = new AddFeedback();
    const selection = createStore<Selection>()((): Selection => CLOSED);
    super([
      store.state,
      settings.state,
      connectivity,
      catalog,
      search.state,
      addFeedback.state,
      selection,
    ]);
    this.store = store;
    this.settings = settings;
    this.connectivity = connectivity;
    this.catalog = catalog;
    this.sectionId = sectionId;
    this.listSearch = search;
    this.search = search.actions;
    this.addFeedback = addFeedback;
    this.selection = selection;
  }

  protected createView(): BelongingsSectionView {
    const section = this.section();
    const { items, loading, awaitingServer, loadFailed, rejectedName, editFailed } =
      this.store.state.getState();
    const sort = this.settings.state.getState();
    const rows = section ? this.rows(section, items, sort) : [];
    const { online } = this.connectivity.getState();
    const failed = loadFailed && online;
    const offline = !online && (awaitingServer || loadFailed);
    const redirect = this.redirect(section);
    const content = section
      ? this.content(rows.length > 0, failed, offline, loading)
      : this.contentWithoutSection(redirect);
    const title = section?.name ?? uk.menu.belongings;
    const categories = (section ? visibleCategories(section) : []).map(
      ({ id, name }): BelongingCategoryOption => ({ value: id, label: name }),
    );
    const addFeedback = this.addFeedback.view(uk.belongings);
    return {
      redirect,
      texts: {
        title,
        documentTitle: uk.belongings.documentTitle(title),
        nameLabel: uk.itemTable.nameLabel,
        categoryLabel: uk.itemTable.categoryLabel,
        loading: uk.belongings.loading,
        offline: uk.belongings.offlineMessage,
        empty: uk.belongings.emptyMessage(title),
        noSections: uk.belongings.noSections,
        retry: uk.belongings.retry,
        namePlaceholder: uk.belongings.namePlaceholder,
        add: uk.belongings.add,
        addOpen: uk.belongings.addOpen,
        addFirst: uk.belongings.addFirst,
        editorTitle: uk.belongings.editorTitle,
        save: uk.itemEditor.save,
        delete: uk.itemEditor.delete,
        cancel: uk.itemEditor.cancel,
        confirmDelete: uk.itemEditor.confirmDelete,
      },
      rows,
      content,
      search: content === "table" ? this.listSearch.view(rows) : null,
      loadError: section && failed ? uk.belongings.loadFailed : null,
      sortBy: sort.sortBy,
      sortDirection: sort.sortDirection,
      nameMaxLength: ITEM_NAME_MAX_LENGTH,
      canAdd: section !== undefined,
      categories,
      defaultCategory: categories[0]?.value ?? OTHER_CATEGORY_ID,
      adding: addFeedback.adding,
      addSuccess: addFeedback.success,
      addError: rejectedName === null ? null : uk.belongings.addFailed(rejectedName),
      editError: editFailed ? uk.belongings.editFailed : null,
      editor: section ? this.editor(section, items) : null,
    };
  }

  /** Дотик до заголовка: новий стовпець — за зростанням, той самий — змінює напрям. */
  readonly sortBy = (column: BelongingsSortColumn): void => {
    this.settings.update(nextSort(this.settings.state.getState(), column));
  };

  readonly retry = (): void => this.store.retry();

  /**
   * Швидке додавання в поточний розділ: лише назва й категорія (REQ-UX-08, REQ-BEL-03). Повертає
   * текст помилки (назва, чужа чи прихована категорія, відмова сервера) або `null`, якщо річ додано.
   */
  readonly add = async ({ name: value, category }: BelongingInput): Promise<string | null> => {
    const name = value.trim();
    const nameError = itemNameError(name, uk.belongings);
    if (nameError !== null) return nameError;
    const section = this.section();
    // Форма пропонує лише видимі категорії розділу, тож інтерфейс сюди не доходить: це лише захист
    // запису.
    if (!section || !this.isOffered(section, category)) return uk.belongings.addFailed(name);
    const saved = await this.addFeedback.track(
      name,
      this.store.add({ name, module: section.id, category }),
      this.connectivity.getState().online,
    );
    return saved ? null : uk.belongings.addFailed(name);
  };

  readonly clearAddFeedback = (): void => this.addFeedback.clear();

  readonly openItem = (id: string): void => {
    const original = this.find(id);
    if (original) this.selection.setState({ original, confirmingDelete: false });
  };

  readonly closeItem = (): void => this.selection.setState(CLOSED);

  /**
   * Пише лише змінені назву й категорію (ADR-009); категорія — лише видима в розділі.
   * Порівнюється з тією, яку показано: річ з невідомою категорією показано як «Інше», і «Інше» з
   * форми — не зміна, тож редагування назви категорію в базі не чіпає. Повертає текст помилки
   * назви або `null`, і тоді картка закривається.
   */
  readonly saveItem = ({ name: value, category }: BelongingInput): string | null => {
    const { original } = this.selection.getState();
    const section = this.section();
    const name = value.trim();
    const nameError = itemNameError(name, uk.belongings);
    if (nameError !== null) return nameError;
    if (section && original && this.find(original.id)) {
      const changes: BelongingChanges = {
        ...(name !== original.name && { name }),
        ...(this.isOffered(section, category) &&
          category !== shownCategory(section, original.category).id && { category }),
      };
      this.store.updateItem(original.id, changes);
    }
    this.closeItem();
    return null;
  };

  /** Кошик у картці: замість полів — питання, чи видалити річ (CLAUDE.md, «Інтерфейс»). */
  readonly requestDelete = (): void =>
    this.selection.setState({ ...this.selection.getState(), confirmingDelete: true });

  readonly cancelDelete = (): void =>
    this.selection.setState({ ...this.selection.getState(), confirmingDelete: false });

  /** Видаляє відкриту річ, лише якщо видалення вже підтверджено. */
  readonly deleteItem = (): void => {
    const { original, confirmingDelete } = this.selection.getState();
    if (original && confirmingDelete) {
      this.store.deleteItem(original.id);
      this.closeItem();
    }
  };

  /** Розділ з адреси, якщо він є в каталозі й не прихований. */
  private section(): CatalogSection | undefined {
    return this.visibleSections().find(({ id }): boolean => id === this.sectionId);
  }

  private visibleSections(): readonly CatalogSection[] {
    return this.catalog.getState().sections.belongings.filter(({ hidden }): boolean => !hidden);
  }

  /**
   * Поки каталог завантажується, адреса без розділу чи з невідомим лишається: першим користувач міг
   * поставити інший розділ, а невідомий може виявитися власним.
   */
  private redirect(section: CatalogSection | undefined): string | null {
    const { sections, loading } = this.catalog.getState();
    const known = sections.belongings.some(({ id }): boolean => id === this.sectionId);
    if (section || (loading && !known)) return null;
    const [first] = this.visibleSections();
    return first ? belongingSectionPath(first.id) : null;
  }

  private isOffered(section: CatalogSection, category: string): boolean {
    return visibleCategories(section).some(({ id }): boolean => id === category);
  }

  private rows(
    section: CatalogSection,
    items: readonly Belonging[],
    sort: BelongingsSortSettings,
  ): readonly BelongingRow[] {
    return items
      .filter((item): boolean => item.module === section.id)
      .toSorted(this.comparator(section, sort))
      .map(({ id, name, category }): BelongingRow => {
        const shown = shownCategory(section, category);
        return { id, name, categoryLabel: shown.name, categoryTone: shown.tone };
      });
  }

  private find(id: string): Belonging | undefined {
    return this.store.state.getState().items.find((item): boolean => item.id === id);
  }

  /**
   * Id категорії — з моменту відкриття картки, а чи показати її, чи «Інше», вирішує поточний
   * каталог. Річ видалили — картка закривається. `selection` при цьому лишається (`createView()`
   * стан не змінює): якщо документ повернеться з тим самим id (сервер відхилив чуже видалення),
   * картка відкриється знову — рідкісний і нешкідливий випадок.
   */
  private editor(section: CatalogSection, items: readonly Belonging[]): BelongingEditorView | null {
    const { original, confirmingDelete } = this.selection.getState();
    const item = items.find(({ id }): boolean => id === original?.id);
    return original && item
      ? {
          id: item.id,
          name: item.name,
          category: shownCategory(section, original.category).id,
          confirmingDelete,
          deleteQuestion: uk.belongings.deleteQuestion(item.name),
        }
      : null;
  }

  private content(
    hasItems: boolean,
    failed: boolean,
    offline: boolean,
    loading: boolean,
  ): BelongingsSectionView["content"] {
    if (hasItems) return "table";
    if (failed) return null;
    if (offline) return "offline";
    return loading ? "loading" : "empty";
  }

  /** Розділу з адреси немає серед видимих: ще завантажується або видимих розділів немає зовсім. */
  private contentWithoutSection(redirect: string | null): BelongingsSectionView["content"] {
    if (redirect !== null) return null;
    return this.catalog.getState().loading ? "loading" : "noSections";
  }

  /** Категорії — у порядку розділу, а не за абеткою; за рівності — за назвою. */
  private comparator(
    section: CatalogSection,
    { sortBy, sortDirection }: BelongingsSortSettings,
  ): (a: Belonging, b: Belonging) => number {
    const position = ({ category }: Belonging): number =>
      section.categories.indexOf(shownCategory(section, category));
    const byCategory = (a: Belonging, b: Belonging): number => position(a) - position(b);
    const selected = sortBy === Column.Category ? byCategory : byName;
    const sign = sortDirection === SortDirection.Descending ? -1 : 1;
    return (a, b): number => sign * selected(a, b) || byName(a, b);
  }
}
