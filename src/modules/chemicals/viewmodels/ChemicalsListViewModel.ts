import { createStore, type StoreApi } from "zustand/vanilla";
import { ITEM_NAME_MAX_LENGTH } from "../../../shared/consts/item.ts";
import { STATUSES } from "../../../shared/consts/status.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { TagTone } from "../../../shared/types/badgeTone.ts";
import type { Status } from "../../../shared/types/status.ts";
import type { SortColumn } from "../../../shared/types/tableSort.ts";
import { nextStatus } from "../../../shared/utils/nextStatus.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import { CHEMICAL_CATEGORIES } from "../consts/categories.ts";
import { CATEGORY_TONES } from "../consts/categoryTones.ts";
import type { ChemicalItem } from "../entities/chemicalItem.ts";
import type { ChemicalsStore } from "../stores/ChemicalsStore.ts";
import type { ListSettingsStore } from "../stores/ListSettingsStore.ts";
import type { ChemicalCategory } from "../types/categories.ts";
import type { ListSettings } from "../types/listSettings.ts";

/** Стан мережі: його передає корінь композиції, бо модуль не імпортує `app/`. */
interface ConnectivitySource extends ViewSource {
  getState: () => { online: boolean };
}

interface ChemicalRow {
  id: string;
  name: string;
  status: Status;
  statusLabel: string;
  /** Назва кнопки статусу для читача екрана: позиція, статус і що зробить дотик. */
  toggleLabel: string;
  categoryLabel: string;
  categoryTone: TagTone;
}

/** Порядок рядків, що застиг з першою зміною статусу; порожній — звичайне сортування. */
interface FrozenOrder {
  ids: readonly string[];
}

interface CategoryOption {
  value: ChemicalCategory;
  label: string;
}

export interface ChemicalsListView {
  texts: typeof uk.chemicals & typeof uk.itemTable;
  nameMaxLength: number;
  categories: readonly CategoryOption[];
  /** Рядки у вибраному порядку, а після першого дотику до статусу — у застиглому. */
  rows: readonly ChemicalRow[];
  /** Що стоїть на місці таблиці; `null` — нічого, бо є лише помилка завантаження. */
  content: "table" | "loading" | "offline" | "empty" | null;
  loadError: string | null;
  /** Сервер відмовився зберегти додану позицію. */
  addError: string | null;
  /** Сервер відмовився змінити статус. */
  statusError: string | null;
  /** Вигляд таблиці, що діє зараз: без стовпця категорії сортування — за статусом. */
  settings: ListSettings;
  /** Рядки стоять не так, як велить сортування: є що застосувати кнопкою «Сортувати». */
  canSort: boolean;
}

const collator = new Intl.Collator("uk");

const byCategory = (a: ChemicalItem, b: ChemicalItem): number =>
  CHEMICAL_CATEGORIES.indexOf(a.category) - CHEMICAL_CATEGORIES.indexOf(b.category);

const byName = (a: ChemicalItem, b: ChemicalItem): number => collator.compare(a.name, b.name);

/** «Немає» зверху: у `STATUSES` порядок зворотний. */
const byStatus = (a: ChemicalItem, b: ChemicalItem): number =>
  STATUSES.indexOf(b.status) - STATUSES.indexOf(a.status);

/** Екран «Побутова хімія»: таблиця позицій, її вигляд і швидке додавання. */
export class ChemicalsListViewModel extends ViewModel<ChemicalsListView> {
  private readonly store: ChemicalsStore;
  private readonly settingsStore: ListSettingsStore;
  private readonly connectivity: ConnectivitySource;
  /** Належить екземпляру, тож нове відкриття екрана сортує заново. */
  private readonly frozenOrder: StoreApi<FrozenOrder>;

  constructor(
    store: ChemicalsStore,
    settingsStore: ListSettingsStore,
    connectivity: ConnectivitySource,
  ) {
    const frozenOrder = createStore<FrozenOrder>()((): FrozenOrder => ({ ids: [] }));
    super([store.state, settingsStore.state, connectivity, frozenOrder]);
    this.store = store;
    this.settingsStore = settingsStore;
    this.connectivity = connectivity;
    this.frozenOrder = frozenOrder;
  }

  protected createView(): ChemicalsListView {
    const { items, loading, awaitingServer, loadFailed, rejectedName, rejectedStatusId } =
      this.store.state.getState();
    const settings = this.activeSettings();
    const compare = this.comparator(settings);
    const ordered = this.order(items, compare);
    const rejectedItem = items.find(({ id }): boolean => id === rejectedStatusId);
    // Без мережі відповіді сервера не буде: замість лоадера чи помилки — пояснення.
    const { online } = this.connectivity.getState();
    const failed = loadFailed && online;
    const offline = !online && (awaitingServer || loadFailed);
    return {
      texts: { ...uk.chemicals, ...uk.itemTable },
      nameMaxLength: ITEM_NAME_MAX_LENGTH,
      categories: CHEMICAL_CATEGORIES.map((value): CategoryOption => ({
        value,
        label: uk.categories.chemicals[value],
      })),
      rows: ordered.map(({ id, name, status, category }): ChemicalRow => ({
        id,
        name,
        status,
        statusLabel: uk.statuses[status],
        toggleLabel: uk.chemicals.toggleStatus(
          name,
          uk.statuses[status],
          uk.statuses[nextStatus(status)],
        ),
        categoryLabel: uk.categories.chemicals[category],
        categoryTone: CATEGORY_TONES[category],
      })),
      content:
        items.length > 0
          ? "table"
          : failed
            ? null
            : offline
              ? "offline"
              : loading
                ? "loading"
                : "empty",
      loadError: failed ? uk.chemicals.loadFailed : null,
      addError: rejectedName === null ? null : uk.chemicals.addFailed(rejectedName),
      statusError: rejectedItem ? uk.chemicals.statusFailed(rejectedItem.name) : null,
      settings,
      canSort: ordered.some((item, index): boolean => {
        const previous = ordered[index - 1];
        return previous !== undefined && compare(previous, item) > 0;
      }),
    };
  }

  /** Повертає текст помилки або `null`, якщо позицію додано. */
  readonly add = (name: string, category: ChemicalCategory): string | null => {
    const trimmed = name.trim();
    if (trimmed === "") {
      return uk.chemicals.nameRequired;
    }
    // Символи рахуємо як firestore.rules, а не як `.length`.
    if (Array.from(trimmed).length > ITEM_NAME_MAX_LENGTH) {
      return uk.chemicals.nameTooLong;
    }
    this.store.add(trimmed, category);
    return null;
  };

  /**
   * Наступний статус — від того, що зараз у store, а не від показаного під час дотику. Рядки
   * лишаються там, де їх бачить користувач, тож дотик не підставляє під палець іншу позицію.
   */
  readonly toggleStatus = (id: string): void => {
    const item = this.store.state.getState().items.find((known): boolean => known.id === id);
    if (item) {
      this.frozenOrder.setState({ ids: this.getSnapshot().rows.map((row): string => row.id) });
      this.store.setStatus(id, nextStatus(item.status));
    }
  };

  readonly retry = (): void => {
    this.store.retry();
  };

  readonly toggleCategory = (): void => {
    const { showCategory, sortBy } = this.settingsStore.state.getState();
    this.settingsStore.update({ showCategory: !showCategory });
    if (sortBy === "category") {
      this.applySort();
    }
  };

  /** Інший стовпець — у типовому напрямку, той самий — у зворотному. */
  readonly sortBy = (column: SortColumn): void => {
    const { sortBy, sortDirection } = this.getSnapshot().settings;
    this.settingsStore.update({
      sortBy: column,
      sortDirection:
        column === sortBy && sortDirection === "ascending" ? "descending" : "ascending",
    });
    this.applySort();
  };

  /** Застосувати поточне сортування: застиглий порядок більше не діє. */
  readonly applySort = (): void => {
    this.frozenOrder.setState({ ids: [] });
  };

  private activeSettings(): ListSettings {
    const settings = this.settingsStore.state.getState();
    return settings.sortBy === "category" && !settings.showCategory
      ? { showCategory: false, sortBy: "status", sortDirection: "ascending" }
      : settings;
  }

  /** Застиглий порядок, якщо він є: нові позиції — у кінці, між собою — за сортуванням. */
  private order(
    items: readonly ChemicalItem[],
    compare: (a: ChemicalItem, b: ChemicalItem) => number,
  ): ChemicalItem[] {
    const { ids } = this.frozenOrder.getState();
    const positions = new Map(ids.map((id, index): [string, number] => [id, index]));
    const position = ({ id }: ChemicalItem): number => positions.get(id) ?? ids.length;
    return items.toSorted((a, b): number => position(a) - position(b) || compare(a, b));
  }

  /** За вибраним стовпцем у вибраному напрямку, далі завжди однаково: за статусом і назвою. */
  private comparator({
    sortBy,
    sortDirection,
  }: ListSettings): (a: ChemicalItem, b: ChemicalItem) => number {
    const bySelected = sortBy === "name" ? byName : sortBy === "category" ? byCategory : byStatus;
    const sign = sortDirection === "descending" ? -1 : 1;
    return (a, b): number => sign * bySelected(a, b) || byStatus(a, b) || byName(a, b);
  }
}
