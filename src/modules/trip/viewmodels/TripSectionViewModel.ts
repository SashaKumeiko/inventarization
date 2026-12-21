import { createStore, type StoreApi } from "zustand/vanilla";
import { MODULE_IDS } from "../../../shared/consts/item.ts";
import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { ListSearchActions } from "../../../shared/types/listSearch.ts";
import type { RouterNavigation } from "../../../shared/types/router.ts";
import { byName, compareText } from "../../../shared/utils/compareItems.ts";
import { formatQuantity } from "../../../shared/utils/quantity.ts";
import { ListSearch } from "../../../shared/viewmodel/ListSearch.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { TRIP_ENTRY_QUANTITY_MAX } from "../consts/limits.ts";
import { TRIP_SECTION_LABELS } from "../consts/sections.ts";
import type { TripEntry } from "../entities/tripEntry.ts";
import type { TripItem } from "../entities/tripItem.ts";
import type { TripList } from "../entities/tripList.ts";
import type { TripListSettingsStore } from "../stores/TripListSettingsStore.ts";
import type { TripSelectionStore } from "../stores/TripSelectionStore.ts";
import type { TripStore } from "../stores/TripStore.ts";
import type { TripSortColumn, TripSortSettings } from "../types/listSettings.ts";
import type { TripItemSection } from "../types/sections.ts";
import type {
  TripAddListOption,
  TripAddView,
  TripRemoveView,
  TripSectionRow,
  TripSectionView,
} from "../types/tripSectionView.ts";
import { tripEntryId } from "../utils/entryId.ts";
import { activeListsByName, findSelectedList } from "../utils/selectedList.ts";

type Store = Pick<TripStore, "state" | "addToLists" | "removeEntry">;

/**
 * Відкрите вікно розділу: «Додати в списки» чи «Точно не беремо?» для позиції `itemId`, і чи
 * store відхилив останнє «Беремо».
 */
interface Dialog {
  kind: "add" | "remove" | null;
  itemId: string | null;
  /** Список, у якому спитали «Точно не беремо?»; у «Додати в списки» — `null`. */
  listId: string | null;
  refused: boolean;
}

const CLOSED: Dialog = { kind: null, itemId: null, listId: null, refused: false };

/** Кількість, коли дотик «Беремо» додає позицію в список (REQ-TRIP-05: статус «взяти»). */
const TAKE_QUANTITY = 1;

/**
 * Розділ «Валізи» з позиціями запасів чи речей (TRIP-03): ті самі позиції з `items`, що в «Запасах»
 * і «Речах» (REQ-TRIP-04), їх статус у вибраному списку «Беремо / Не беремо» (REQ-TRIP-05, 06),
 * позначка запасу «немає», сортування заголовками й пошук за назвою (REQ-TRIP-10, 11). Дотик
 * «Не беремо» → «Беремо» додає позицію в список одразу, а навпаки — лише після «Точно не
 * беремо?». «Додати в списки» додає позицію в кілька активних списків одним batch. В архівному
 * списку статуси лише для перегляду (REQ-TRIP-13). Розділ — параметр адреси.
 */
export class TripSectionViewModel extends ViewModel<TripSectionView, [section: TripItemSection]> {
  private readonly store: Store;
  private readonly selection: Pick<TripSelectionStore, "state">;
  private readonly settings: Pick<TripListSettingsStore, "state" | "update">;
  private readonly router: RouterNavigation;
  /** Розділи «Запасів» і «Речей» з тими самими позиціями: порожній розділ веде туди додавати. */
  private readonly sourcePaths: Readonly<Record<TripItemSection, string>>;
  private readonly section: TripItemSection;
  private readonly listSearch: ListSearch;
  private readonly dialog: StoreApi<Dialog>;
  /** Відписка від stores, поки відкрите вікно: вікно, що зникло, закривається (`watchDialog`). */
  #unwatchDialog: (() => void) | null = null;
  /** Дії пошуку для компонента. */
  readonly search: ListSearchActions;

  constructor(
    store: Store,
    selection: Pick<TripSelectionStore, "state">,
    settings: Pick<TripListSettingsStore, "state" | "update">,
    router: RouterNavigation,
    sourcePaths: Readonly<Record<TripItemSection, string>>,
    section: TripItemSection,
  ) {
    const search = new ListSearch((): readonly TripSectionRow[] => this.getSnapshot().rows);
    const dialog = createStore<Dialog>()((): Dialog => CLOSED);
    super([store.state, selection.state, settings.state, search.state, dialog]);
    this.store = store;
    this.selection = selection;
    this.settings = settings;
    this.router = router;
    this.sourcePaths = sourcePaths;
    this.section = section;
    this.listSearch = search;
    this.search = search.actions;
    this.dialog = dialog;
  }

  protected createView(): TripSectionView {
    const { lists, entries, items } = this.store.state.getState();
    const selected = this.selectedList();
    const inSelected = new Set(
      entries
        .filter(({ listId }): boolean => listId === selected?.id)
        .map(({ itemId }): string => itemId),
    );
    const sort = this.settings.state.getState();
    const rows = items
      .filter(({ module }): boolean => module === this.section)
      .map((item): TripSectionRow => this.row(item, inSelected.has(item.id)))
      .toSorted(comparator(sort));
    const content = rows.length > 0 ? "table" : "empty";
    const t = uk.trip;
    const title = TRIP_SECTION_LABELS[this.section];
    return {
      texts: {
        title,
        nameLabel: uk.itemTable.nameLabel,
        categoryLabel: uk.itemTable.categoryLabel,
        takeLabel: t.takeLabel,
        empty: t.sectionEmpty(title),
        openSource: t.openSource(title),
        addToLists: t.addToLists,
        listsLabel: t.listsLabel,
        quantityLabel: t.quantityLabel,
        noActiveLists: t.noActiveLists,
        allInLists: t.allInLists,
        done: t.done,
        cancel: t.cancel,
        removeTitle: t.removeTitle,
        remove: t.remove,
      },
      rows,
      content,
      search: content === "table" ? this.listSearch.view(rows) : null,
      sortBy: sort.sortBy,
      sortDirection: sort.sortDirection,
      readOnly: selected === undefined || selected.archivedAt !== null,
      refused: this.dialog.getState().refused ? t.refused : null,
      add: this.addView(lists, entries, items, selected),
      remove: this.removeView(items, selected),
    };
  }

  /** Дотик до заголовка: новий стовпець — за зростанням, той самий — змінює напрям. */
  readonly sortBy = (column: TripSortColumn): void => {
    const { sortBy, sortDirection } = this.settings.state.getState();
    this.settings.update({
      sortBy: column,
      sortDirection:
        column === sortBy && sortDirection === SortDirection.Ascending
          ? SortDirection.Descending
          : SortDirection.Ascending,
    });
  };

  /**
   * Дотик до статусу у вибраному активному списку: «Не беремо» → «Беремо» одразу додає позицію зі
   * статусом «взяти» і кількістю 1; «Беремо» → спершу питання «Точно не беремо?» (REQ-TRIP-06).
   * Питання пам'ятає свій список. Відхилене store «Беремо» (списки щойно змінилися) розділ пояснює.
   */
  readonly toggle = (itemId: string): void => {
    const list = this.selectedList();
    if (!list || list.archivedAt !== null) return;
    if (this.inList(list.id, itemId)) {
      this.openDialog({ kind: "remove", itemId, listId: list.id, refused: false });
    } else {
      this.close(!this.store.addToLists(itemId, [list.id], TAKE_QUANTITY));
    }
  };

  /**
   * «Не беремо» після підтвердження: прибирає позицію зі списку, у якому питали, — лише поки він
   * вибраний. Інакше (список видалила інша людина, вибір перейшов на інший) нічого не змінює.
   */
  readonly confirmRemove = (): void => {
    const { kind, itemId, listId } = this.dialog.getState();
    if (
      kind === "remove" &&
      itemId !== null &&
      listId !== null &&
      this.selectedList()?.id === listId
    ) {
      this.store.removeEntry(listId, itemId);
    }
    this.closeDialog();
  };

  /** «Додати в списки» для позиції (дотик до назви). */
  readonly openAdd = (itemId: string): void =>
    this.openDialog({ kind: "add", itemId, listId: null, refused: false });

  readonly closeDialog = (): void => this.close(false);

  /**
   * «Готово»: додає позицію в кожен вибраний активний список, де її ще немає, зі статусом «взяти»
   * і кількістю (REQ-TRIP-06) одним batch. Списки, де позиція вже є, не змінюються — їх статус і
   * кількість лишаються. Повертає текст помилки або `null`, і тоді вікно закривається.
   */
  readonly addToLists = (listIds: readonly string[], quantityText: string): string | null => {
    const { kind, itemId } = this.dialog.getState();
    if (kind !== "add" || itemId === null) return null;
    const quantity = parseTakeQuantity(quantityText);
    if (quantity === null) return uk.trip.quantityInvalid(formatQuantity(TRIP_ENTRY_QUANTITY_MAX));
    const { lists } = this.store.state.getState();
    const added = activeListsByName(lists)
      .filter(({ id }): boolean => listIds.includes(id) && !this.inList(id, itemId))
      .map(({ id }): string => id);
    if (added.length === 0) return uk.trip.listsRequired;
    if (!this.store.addToLists(itemId, added, quantity)) return uk.trip.refused;
    this.closeDialog();
    return null;
  };

  /** Порожній розділ: перейти туди, де такі позиції додають. */
  readonly openSource = (): void => {
    void this.router.navigate(this.sourcePaths[this.section]);
  };

  /**
   * Відкриває вікно й стежить за stores, поки воно відкрите: вікно, якого вже не показати (позицію
   * видалили, запис прибрали, список заархівували чи вибір змінився), закривається, тож не
   * з'явиться знову саме, коли умова повернеться. Стежить лише за відкритим вікном.
   */
  private openDialog(dialog: Dialog): void {
    this.#unwatchDialog?.();
    this.dialog.setState(dialog);
    const closeIfGone = (): void => {
      const { lists, entries, items } = this.store.state.getState();
      const selected = this.selectedList();
      if (!this.addView(lists, entries, items, selected) && !this.removeView(items, selected)) {
        this.closeDialog();
      }
    };
    const unsubscribes = [
      this.store.state.subscribe(closeIfGone),
      this.selection.state.subscribe(closeIfGone),
    ];
    this.#unwatchDialog = (): void => {
      for (const unsubscribe of unsubscribes) unsubscribe();
    };
  }

  /** Закриває вікно; `refused` — store щойно відхилив «Беремо». */
  private close(refused: boolean): void {
    this.#unwatchDialog?.();
    this.#unwatchDialog = null;
    this.dialog.setState({ ...CLOSED, refused });
  }

  private selectedList(): TripList | undefined {
    return findSelectedList(
      this.store.state.getState().lists,
      this.selection.state.getState().listId,
    );
  }

  private inList(listId: string, itemId: string): boolean {
    const id = tripEntryId(listId, itemId);
    return this.store.state.getState().entries.some((entry): boolean => entry.id === id);
  }

  private row(item: TripItem, taking: boolean): TripSectionRow {
    const t = uk.trip;
    const statusLabel = taking ? t.taking : t.notTaking;
    return {
      id: item.id,
      name: item.name,
      categoryLabel: categoryLabels(this.section)[item.category] ?? t.unknownCategory,
      // Кольори категорій належать модулям запасів і речей; «Валіза» їх не знає (як покупки).
      categoryTone: "neutral",
      taking,
      statusLabel,
      toggleLabel: t.toggleTaking(item.name),
      outOfStock: item.status === "urgent" ? t.outOfStock : null,
    };
  }

  /** Вікно до позиції, якої вже немає (видалила інша людина), закривається. */
  private addView(
    lists: readonly TripList[],
    entries: readonly TripEntry[],
    items: readonly TripItem[],
    selected: TripList | undefined,
  ): TripAddView | null {
    const { kind, itemId } = this.dialog.getState();
    const item = items.find(({ id }): boolean => id === itemId);
    if (kind !== "add" || !item) return null;
    const ids = new Set(entries.map(({ id }): string => id));
    const options = activeListsByName(lists).map((list): TripAddListOption => {
      const inList = ids.has(tripEntryId(list.id, item.id));
      return {
        id: list.id,
        label: inList ? uk.trip.alreadyInList(list.name) : list.name,
        inList,
        checked: inList || list.id === selected?.id,
      };
    });
    return {
      itemId: item.id,
      title: uk.trip.addToListsOf(item.name),
      lists: options,
      canAdd: options.some(({ inList }): boolean => !inList),
      quantity: TAKE_QUANTITY,
    };
  }

  /**
   * Питання зникає, якщо позицію тим часом прибрали зі списку, список заархівували чи вибрано
   * інший (свій видалила інша людина).
   */
  private removeView(
    items: readonly TripItem[],
    selected: TripList | undefined,
  ): TripRemoveView | null {
    const { kind, itemId, listId } = this.dialog.getState();
    const item = items.find(({ id }): boolean => id === itemId);
    if (kind !== "remove" || !item || !selected || selected.id !== listId) return null;
    if (selected.archivedAt !== null || !this.inList(selected.id, item.id)) return null;
    return { itemId: item.id, question: uk.trip.removeQuestion(item.name, selected.name) };
  }
}

/** Підписи категорій розділу: запаси — свого модуля, речі — спільні для всіх розділів речей. */
function categoryLabels(section: TripItemSection): Partial<Record<string, string>> {
  const stock = MODULE_IDS.find((id): boolean => id === section);
  return stock ? uk.categories[stock] : uk.categories.belongings;
}

/** Категорія — за підписом; статус — «Беремо» вище; за рівності — за назвою. */
function comparator({
  sortBy,
  sortDirection,
}: TripSortSettings): (a: TripSectionRow, b: TripSectionRow) => number {
  const selected = {
    [Column.Name]: byName,
    [Column.Category]: (a: TripSectionRow, b: TripSectionRow): number =>
      compareText(a.categoryLabel, b.categoryLabel),
    [Column.Status]: (a: TripSectionRow, b: TripSectionRow): number =>
      Number(b.taking) - Number(a.taking),
  }[sortBy];
  const sign = sortDirection === SortDirection.Descending ? -1 : 1;
  return (a, b): number => sign * selected(a, b) || byName(a, b);
}

/** Кількість — ціле від 1 до межі store; інакше `null`. */
function parseTakeQuantity(text: string): number | null {
  const value = text.trim();
  if (!/^\d+$/.test(value)) return null;
  const quantity = Number(value);
  return quantity >= 1 && quantity <= TRIP_ENTRY_QUANTITY_MAX ? quantity : null;
}
