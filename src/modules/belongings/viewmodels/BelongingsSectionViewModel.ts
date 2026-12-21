import { createStore, type StoreApi } from "zustand/vanilla";
import { ITEM_NAME_MAX_LENGTH } from "../../../shared/consts/item.ts";
import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { ListSearchActions } from "../../../shared/types/listSearch.ts";
import { byName } from "../../../shared/utils/compareItems.ts";
import { itemNameError } from "../../../shared/utils/itemValidators.ts";
import { AddFeedback } from "../../../shared/viewmodel/AddFeedback.ts";
import { ListSearch } from "../../../shared/viewmodel/ListSearch.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import { BELONGING_CATEGORY_TONES } from "../consts/categoryTones.ts";
import { BELONGINGS_START_PATH } from "../consts/paths.ts";
import { BELONGING_SECTIONS } from "../consts/sections.ts";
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
import type { BelongingSection } from "../types/sections.ts";
import { findSectionCategory, sectionCategories } from "../utils/sectionCategories.ts";

interface Connectivity extends ViewSource {
  getState: () => { online: boolean };
}

/** Відкрита картка: значення на момент відкриття — з ними порівнюються зміни (ADR-009). */
interface Selection {
  id: string | null;
  original: BelongingInput | null;
  confirmingDelete: boolean;
}

const CLOSED: Selection = { id: null, original: null, confirmingDelete: false };

/** Розділ, на який веде адреса без розділу чи з невідомим. */
const FIRST_SECTION = BELONGING_SECTIONS[0];

/**
 * Екран розділу сторінки «Речі»: речі одного розділу зі спільного store, сортування заголовками
 * стовпців (назва, категорія) і пошук за назвою в шапці (REQ-BEL-04, BEL-02); швидке додавання,
 * картка з назвою й категорією та видалення з підтвердженням (REQ-BEL-02, REQ-BEL-03, BEL-03).
 * Форма й картка пропонують і приймають лише категорії розділу. Розділ — параметр адреси: новий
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
  /** Розділ з адреси; `null` — адреса без розділу чи з невідомим. */
  private readonly section: BelongingSection | null;
  private readonly listSearch: ListSearch;
  private readonly addFeedback: AddFeedback;
  private readonly selection: StoreApi<Selection>;
  /** Дії пошуку для компонента. */
  readonly search: ListSearchActions;

  constructor(
    store: Pick<BelongingsStore, "state" | "retry" | "add" | "updateItem" | "deleteItem">,
    settings: Pick<BelongingsListSettingsStore, "state" | "update">,
    connectivity: Connectivity,
    section: string | undefined,
  ) {
    const search = new ListSearch((): readonly BelongingRow[] => this.getSnapshot().rows);
    const addFeedback = new AddFeedback();
    const selection = createStore<Selection>()((): Selection => CLOSED);
    super([store.state, settings.state, connectivity, search.state, addFeedback.state, selection]);
    this.store = store;
    this.settings = settings;
    this.connectivity = connectivity;
    this.section = BELONGING_SECTIONS.find((known): boolean => known === section) ?? null;
    this.listSearch = search;
    this.search = search.actions;
    this.addFeedback = addFeedback;
    this.selection = selection;
  }

  protected createView(): BelongingsSectionView {
    const section = this.currentSection();
    const { items, loading, awaitingServer, loadFailed, rejectedName, editFailed } =
      this.store.state.getState();
    const sort = this.settings.state.getState();
    const rows = items
      .filter((item): boolean => item.module === section)
      .toSorted(this.comparator(section, sort))
      .map(({ id, name, category }): BelongingRow => ({
        id,
        name,
        categoryLabel: uk.categories.belongings[category],
        categoryTone: BELONGING_CATEGORY_TONES[category],
      }));
    const { online } = this.connectivity.getState();
    const failed = loadFailed && online;
    const offline = !online && (awaitingServer || loadFailed);
    const content = this.content(rows.length > 0, failed, offline, loading);
    const title = uk.belongings.sections[section];
    const sectionValues = sectionCategories(section);
    const categories = sectionValues.map((value): BelongingCategoryOption => ({
      value,
      label: uk.categories.belongings[value],
    }));
    const addFeedback = this.addFeedback.view(uk.belongings);
    return {
      redirect: this.section === null ? BELONGINGS_START_PATH : null,
      texts: {
        title,
        documentTitle: uk.belongings.documentTitle(title),
        nameLabel: uk.itemTable.nameLabel,
        categoryLabel: uk.itemTable.categoryLabel,
        loading: uk.belongings.loading,
        offline: uk.belongings.offlineMessage,
        empty: uk.belongings.emptyMessage(title),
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
      loadError: failed ? uk.belongings.loadFailed : null,
      sortBy: sort.sortBy,
      sortDirection: sort.sortDirection,
      nameMaxLength: ITEM_NAME_MAX_LENGTH,
      categories,
      defaultCategory: sectionValues[0] ?? "other",
      adding: addFeedback.adding,
      addSuccess: addFeedback.success,
      addError: rejectedName === null ? null : uk.belongings.addFailed(rejectedName),
      editError: editFailed ? uk.belongings.editFailed : null,
      editor: this.editor(items),
    };
  }

  /** Дотик до заголовка: новий стовпець — за зростанням, той самий — змінює напрям. */
  readonly sortBy = (column: BelongingsSortColumn): void => {
    const { sortBy, sortDirection } = this.settings.state.getState();
    this.settings.update({
      sortBy: column,
      sortDirection:
        column === sortBy && sortDirection === SortDirection.Ascending
          ? SortDirection.Descending
          : SortDirection.Ascending,
    });
  };

  readonly retry = (): void => this.store.retry();

  /**
   * Швидке додавання в поточний розділ: лише назва й категорія (REQ-UX-08, REQ-BEL-03). Повертає
   * текст помилки (назва, чужа категорія чи відмова сервера) або `null`, якщо річ додано.
   */
  readonly add = async ({ name: value, category }: BelongingInput): Promise<string | null> => {
    const name = value.trim();
    const nameError = itemNameError(name, uk.belongings);
    if (nameError !== null) return nameError;
    const section = this.currentSection();
    const sectionCategory = findSectionCategory(section, category);
    // Форма пропонує лише категорії розділу, тож інтерфейс сюди не доходить: це лише захист запису.
    if (sectionCategory === null) return uk.belongings.addFailed(name);
    const saved = await this.addFeedback.track(
      name,
      this.store.add({ name, module: section, category: sectionCategory }),
      this.connectivity.getState().online,
    );
    return saved ? null : uk.belongings.addFailed(name);
  };

  readonly clearAddFeedback = (): void => this.addFeedback.clear();

  readonly openItem = (id: string): void => {
    const item = this.find(id);
    if (item) {
      this.selection.setState({
        id,
        original: { name: item.name, category: item.category },
        confirmingDelete: false,
      });
    }
  };

  readonly closeItem = (): void => this.selection.setState(CLOSED);

  /**
   * Пише лише змінені назву й категорію (ADR-009); категорія — лише з розділу речі. Повертає
   * текст помилки назви або `null`, і тоді картка закривається.
   */
  readonly saveItem = ({ name: value, category }: BelongingInput): string | null => {
    const { id, original } = this.selection.getState();
    const item = id === null ? undefined : this.find(id);
    const name = value.trim();
    const nameError = itemNameError(name, uk.belongings);
    if (nameError !== null) return nameError;
    if (item && original) {
      const sectionCategory = findSectionCategory(item.module, category);
      const changes: BelongingChanges = {
        ...(name !== original.name && { name }),
        ...(sectionCategory !== null &&
          sectionCategory !== original.category && { category: sectionCategory }),
      };
      this.store.updateItem(item.id, changes);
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
    const { id, confirmingDelete } = this.selection.getState();
    if (id !== null && confirmingDelete) {
      this.store.deleteItem(id);
      this.closeItem();
    }
  };

  private currentSection(): BelongingSection {
    return this.section ?? FIRST_SECTION;
  }

  private find(id: string): Belonging | undefined {
    return this.store.state.getState().items.find((item): boolean => item.id === id);
  }

  /**
   * Картка показує поточні дані речі; річ видалили — картка закривається. `selection` при цьому
   * лишається (`createView()` стан не змінює): якщо документ повернеться з тим самим id (сервер
   * відхилив чуже видалення), картка відкриється знову — рідкісний і нешкідливий випадок.
   */
  private editor(items: readonly Belonging[]): BelongingEditorView | null {
    const { id, confirmingDelete } = this.selection.getState();
    const item = items.find((known): boolean => known.id === id);
    return item
      ? {
          id: item.id,
          name: item.name,
          category: item.category,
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

  /** Категорії — у порядку розділу (Q-23), а не за абеткою; за рівності — за назвою. */
  private comparator(
    section: BelongingSection,
    { sortBy, sortDirection }: BelongingsSortSettings,
  ): (a: Belonging, b: Belonging) => number {
    const categories: readonly string[] = sectionCategories(section);
    const byCategory = (a: Belonging, b: Belonging): number =>
      categories.indexOf(a.category) - categories.indexOf(b.category);
    const selected = sortBy === Column.Category ? byCategory : byName;
    const sign = sortDirection === SortDirection.Descending ? -1 : 1;
    return (a, b): number => sign * selected(a, b) || byName(a, b);
  }
}
