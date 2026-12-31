import { DialogWatcher } from "../../../shared/viewmodel/DialogWatcher.ts";
import { nextSort } from "../../../shared/utils/nextSort.ts";
import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { ListSearchActions } from "../../../shared/types/listSearch.ts";
import type { RouterNavigation } from "../../../shared/types/router.ts";
import { byName } from "../../../shared/utils/compareItems.ts";
import { formatQuantity } from "../../../shared/utils/quantity.ts";
import { ListSearch } from "../../../shared/viewmodel/ListSearch.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import {
  type CatalogSection,
  type CatalogStore,
  categoryPosition,
  sectionIcon,
  sectionPosition,
  shownCategory,
  shownSection,
  visibleSections,
} from "../../catalog/index.ts";
import { TRIP_ENTRY_QUANTITY_MAX } from "../consts/limits.ts";
import type { TripEntry } from "../entities/tripEntry.ts";
import type { TripItem } from "../entities/tripItem.ts";
import type { TripList } from "../entities/tripList.ts";
import type { TripRoadSettingsStore } from "../stores/TripListSettingsStore.ts";
import type { TripSelectionStore } from "../stores/TripSelectionStore.ts";
import type { TripStore } from "../stores/TripStore.ts";
import type { TripRoadSortColumn, TripSortSettings } from "../types/listSettings.ts";
import type { TripClearView, TripRoadRow, TripRoadView } from "../types/tripRoadView.ts";
import type { TripMenuAction } from "../types/tripScreenView.ts";
import type { TripRemoveView } from "../types/tripSectionView.ts";
import { tripEntryId } from "../utils/entryId.ts";
import { parseTripQuantity } from "../utils/quantity.ts";
import { tripSectionPath } from "../utils/sectionPath.ts";
import { findSelectedList } from "../utils/selectedList.ts";
import { tripSections } from "../utils/tripSections.ts";

type Store = Pick<
  TripStore,
  "state" | "setEntryStatus" | "setEntryQuantity" | "removeEntry" | "clearPacked"
>;

/**
 * Відкрите питання розділу: «Точно не беремо?» для позиції `itemId` чи «Очистити відмітки?», і
 * чи store відхилив останню дію.
 */
interface Dialog {
  kind: "remove" | "clear" | null;
  itemId: string | null;
  /** Список, у якому спитали: дія змінює лише його, поки він вибраний. */
  listId: string | null;
  refused: boolean;
}

const CLOSED: Dialog = { kind: null, itemId: null, listId: null, refused: false };

const ENABLED: TripMenuAction = { enabled: true, hint: null };

/** Запис вибраного списку з його позицією. */
interface Packing {
  entry: TripEntry;
  item: TripItem;
}

/**
 * Розділ «В дорогу» (TRIP-04): усі позиції вибраного списку — чекбокс «у валізі», назва, плашка
 * категорії, кількість «скільки взяти» й іконка розділу з каталогу, зокрема прихованого
 * (REQ-CAT-03); типово «Взяти» зверху (REQ-TRIP-07, 08); сортування заголовками — як у розділах з
 * позиціями, своє збережене. «Прибрати зі списку» і «Очистити» (REQ-TRIP-09) — лише після
 * підтвердження; питання пам'ятає свій список. В архівному списку все лише для перегляду
 * (REQ-TRIP-13). Плашку «Усе зібрано» й архівування показує шапка (`TripViewModel`): там уже є
 * перевірка заповненого архіву.
 */
export class TripRoadViewModel extends ViewModel<TripRoadView> {
  private readonly store: Store;
  private readonly selection: Pick<TripSelectionStore, "state" | "setAddOnlyToSelected">;
  private readonly settings: Pick<TripRoadSettingsStore, "state" | "update">;
  private readonly router: RouterNavigation;
  private readonly catalog: CatalogStore["state"];
  private readonly listSearch: ListSearch;
  private readonly dialog: DialogWatcher<Dialog>;
  /** Дії пошуку для компонента. */
  readonly search: ListSearchActions;

  constructor(
    store: Store,
    selection: Pick<TripSelectionStore, "state" | "setAddOnlyToSelected">,
    settings: Pick<TripRoadSettingsStore, "state" | "update">,
    router: RouterNavigation,
    catalog: CatalogStore["state"],
  ) {
    const search = new ListSearch((): readonly TripRoadRow[] => this.getSnapshot().rows);
    const dialog = new DialogWatcher<Dialog>(CLOSED, [store.state, selection.state]);
    super([store.state, selection.state, settings.state, catalog, search.state, dialog.state]);
    this.store = store;
    this.selection = selection;
    this.settings = settings;
    this.router = router;
    this.catalog = catalog;
    this.listSearch = search;
    this.search = search.actions;
    this.dialog = dialog;
  }

  protected createView(): TripRoadView {
    const { entries, items } = this.store.state.getState();
    const selected = this.selectedList();
    const own = selected ? this.entriesOf(selected.id) : [];
    const sort = this.settings.state.getState();
    const sections = this.sections();
    const rows = own
      .flatMap((entry): Packing[] => {
        const item = items.find(({ id }): boolean => id === entry.itemId);
        return item ? [{ entry, item }] : [];
      })
      .toSorted(comparator(sections, sort))
      .map((packing): TripRoadRow => row(sections, packing));
    const content = selected ? (rows.length > 0 ? "table" : "empty") : null;
    const readOnly = selected === undefined || selected.archivedAt !== null;
    const t = uk.trip;
    return {
      texts: {
        title: t.sections.road,
        nameLabel: uk.itemTable.nameLabel,
        categoryLabel: uk.itemTable.categoryLabel,
        packedLabel: t.packedLabel,
        quantityColumn: t.quantityColumn,
        quantityLabel: t.quantityLabel,
        sectionLabel: t.sectionLabel,
        removeLabel: t.removeLabel,
        empty: readOnly ? t.roadEmptyArchived : t.roadEmpty,
        clear: t.clear,
        clearTitle: t.clearTitle,
        removeTitle: t.removeTitle,
        remove: t.remove,
        cancel: t.cancel,
        settingsLabel: t.roadSettingsLabel,
        settingsTitle: t.roadSettingsTitle,
        addingSettingsLabel: t.addingSettingsLabel,
        addOnlyToSelected: t.addOnlyToSelected,
        done: t.done,
      },
      rows,
      content,
      addItems: readOnly || visibleSections(sections).length === 0 ? null : t.addItems,
      search: content === "table" ? this.listSearch.view(rows) : null,
      sortBy: sort.sortBy,
      sortDirection: sort.sortDirection,
      addOnlyToSelected: this.selection.state.getState().addOnlyToSelected,
      readOnly,
      clear: this.clearAction(readOnly, rows),
      refused: this.dialog.getState().refused ? t.refused : null,
      remove: this.removeView(items, entries, selected),
      confirmClear: this.clearView(selected),
    };
  }

  /** Дотик до чекбокса: «Взяти» ↔ «У валізі» у вибраному активному списку (REQ-TRIP-07). */
  readonly togglePacked = (itemId: string, packed: boolean): void => {
    const list = this.selectedList();
    if (!list || list.archivedAt !== null) return;
    this.close(!this.store.setEntryStatus(list.id, itemId, packed ? "packed" : "toTake"));
  };

  /**
   * Нова кількість у списку рядка `listId` (REQ-TRIP-08): ціле від 1 до межі store. Пише, лише
   * поки цей список вибраний і активний: чернетка, що пережила видалення, архівування чи зміну
   * вибору, не потрапить в інший список. Повертає текст помилки або `null`; та сама кількість
   * нічого не пише.
   */
  readonly saveQuantity = (listId: string, itemId: string, text: string): string | null => {
    const quantity = parseTripQuantity(text);
    if (quantity === null) return uk.trip.quantityInvalid(formatQuantity(TRIP_ENTRY_QUANTITY_MAX));
    const list = this.selectedList();
    if (list?.id !== listId || list.archivedAt !== null) return uk.trip.refused;
    const entry = this.entriesOf(listId).find((own): boolean => own.itemId === itemId);
    if (entry?.quantity === quantity) return null;
    if (!this.store.setEntryQuantity(listId, itemId, quantity)) return uk.trip.refused;
    this.close(false);
    return null;
  };

  /** «Прибрати зі списку»: спершу «Точно не беремо?». */
  readonly requestRemove = (itemId: string): void => {
    const list = this.selectedList();
    if (!list || list.archivedAt !== null) return;
    this.openDialog({ kind: "remove", itemId, listId: list.id, refused: false });
  };

  /** Прибирає позицію лише зі списку, у якому питали, і лише поки він вибраний. */
  readonly confirmRemove = (): void => {
    const { kind, itemId, listId } = this.dialog.getState();
    if (kind === "remove" && itemId !== null && listId !== null && this.isSelected(listId)) {
      this.close(!this.store.removeEntry(listId, itemId));
    } else {
      this.closeDialog();
    }
  };

  /** «Очистити»: спершу питання (REQ-TRIP-09). */
  readonly requestClear = (): void => {
    const list = this.selectedList();
    if (!list || list.archivedAt !== null) return;
    this.openDialog({ kind: "clear", itemId: null, listId: list.id, refused: false });
  };

  /** Знімає відмітки «у валізі» одним batch лише в списку, у якому питали. */
  readonly confirmClear = (): void => {
    const { kind, listId } = this.dialog.getState();
    if (kind === "clear" && listId !== null && this.isSelected(listId)) {
      this.close(!this.store.clearPacked(listId));
    } else {
      this.closeDialog();
    }
  };

  readonly closeDialog = (): void => this.close(false);

  /** Дотик до заголовка: новий стовпець — за зростанням, той самий — змінює напрям. */
  readonly sortBy = (column: TripRoadSortColumn): void => {
    this.settings.update(nextSort(this.settings.state.getState(), column));
  };

  /** Перемикач «Додавати лише у вибраний список» у налаштуваннях «В дорогу». */
  readonly setAddOnlyToSelected = (value: boolean): void => {
    this.selection.setAddOnlyToSelected(value);
  };

  /** Порожній список: до першого розділу з позиціями на панелі, де їх відмічають «Беремо». */
  readonly addItems = (): void => {
    const first = visibleSections(this.sections())[0];
    if (first) {
      void this.router.navigate(tripSectionPath(first.id));
    }
  };

  private sections(): readonly CatalogSection[] {
    return tripSections(this.catalog.getState().sections);
  }

  /**
   * Відкриває питання й стежить за stores, поки воно відкрите: питання, якого вже не показати
   * (позицію прибрали, список видалили чи заархівували, вибір змінився), закривається — як у
   * `TripSectionViewModel`.
   */
  private openDialog(dialog: Dialog): void {
    this.dialog.open(dialog, (): boolean => {
      const { entries, items } = this.store.state.getState();
      const selected = this.selectedList();
      return Boolean(this.removeView(items, entries, selected) || this.clearView(selected));
    });
  }

  /** Закриває питання; `refused` — store щойно відхилив дію. */
  private close(refused: boolean): void {
    this.dialog.close({ refused });
  }

  private selectedList(): TripList | undefined {
    return findSelectedList(
      this.store.state.getState().lists,
      this.selection.state.getState().listId,
    );
  }

  private isSelected(listId: string): boolean {
    return this.selectedList()?.id === listId;
  }

  private entriesOf(listId: string): readonly TripEntry[] {
    return this.store.state.getState().entries.filter((entry): boolean => entry.listId === listId);
  }

  private clearAction(readOnly: boolean, rows: readonly TripRoadRow[]): TripMenuAction {
    if (readOnly) return { enabled: false, hint: uk.trip.archivedHint };
    return rows.some(({ packed }): boolean => packed)
      ? ENABLED
      : { enabled: false, hint: uk.trip.clearNothingHint };
  }

  /** Питання зникає, якщо позицію прибрали, список заархівували чи вибрано інший. */
  private removeView(
    items: readonly TripItem[],
    entries: readonly TripEntry[],
    selected: TripList | undefined,
  ): TripRemoveView | null {
    const { kind, itemId, listId } = this.dialog.getState();
    if (kind !== "remove" || !selected || selected.id !== listId || selected.archivedAt !== null) {
      return null;
    }
    const item = items.find(({ id }): boolean => id === itemId);
    const inList = entries.some(
      (entry): boolean => entry.listId === selected.id && entry.itemId === itemId,
    );
    if (!item || !inList) return null;
    return { itemId: item.id, question: uk.trip.removeQuestion(item.name, selected.name) };
  }

  /** Питання зникає, якщо список заархівували, видалили чи вибрано інший. */
  private clearView(selected: TripList | undefined): TripClearView | null {
    const { kind, listId } = this.dialog.getState();
    if (kind !== "clear" || !selected || selected.id !== listId || selected.archivedAt !== null) {
      return null;
    }
    return { question: uk.trip.clearQuestion(selected.name) };
  }
}

function row(sections: readonly CatalogSection[], { entry, item }: Packing): TripRoadRow {
  const section = shownSection(sections, item.module);
  const category = shownCategory(section, item.category);
  return {
    id: tripEntryId(entry.listId, item.id),
    listId: entry.listId,
    itemId: item.id,
    name: item.name,
    categoryLabel: category.name,
    categoryTone: category.tone,
    packed: isPacked(entry),
    packedLabel: uk.trip.togglePacked(item.name),
    quantity: entry.quantity,
    quantityText: formatQuantity(entry.quantity),
    section: { id: section.id, label: section.name, icon: sectionIcon(section.icon) },
    removeLabel: uk.trip.removeFromList(item.name),
  };
}

function isPacked({ status }: TripEntry): boolean {
  return status === "packed";
}

/**
 * Розділ — у порядку нижньої панелі (невідомий — у кінці), категорія — розділ за розділом у його
 * порядку, як у «Покупках», статус — «Взяти» вище; за рівності — за назвою.
 */
function comparator(
  sections: readonly CatalogSection[],
  { sortBy, sortDirection }: TripSortSettings<TripRoadSortColumn>,
): (a: Packing, b: Packing) => number {
  const byModule = (a: Packing, b: Packing): number =>
    sectionPosition(sections, a.item.module) - sectionPosition(sections, b.item.module);
  const inSection = ({ item }: Packing): number =>
    categoryPosition(shownSection(sections, item.module), item.category);
  const selected = {
    [Column.Name]: (a: Packing, b: Packing): number => byName(a.item, b.item),
    [Column.Category]: (a: Packing, b: Packing): number =>
      byModule(a, b) || inSection(a) - inSection(b),
    [Column.Status]: (a: Packing, b: Packing): number =>
      Number(isPacked(a.entry)) - Number(isPacked(b.entry)),
    [Column.Quantity]: (a: Packing, b: Packing): number => a.entry.quantity - b.entry.quantity,
    [Column.Module]: byModule,
  }[sortBy];
  const sign = sortDirection === SortDirection.Descending ? -1 : 1;
  return (a, b): number => sign * selected(a, b) || byName(a.item, b.item);
}
