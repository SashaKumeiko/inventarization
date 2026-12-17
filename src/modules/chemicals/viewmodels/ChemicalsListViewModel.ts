import { ITEM_NAME_MAX_LENGTH } from "../../../shared/consts/item.ts";
import { STATUSES } from "../../../shared/consts/status.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { Status } from "../../../shared/types/status.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import { CHEMICAL_CATEGORIES } from "../consts/categories.ts";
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
  categoryLabel: string;
}

interface CategoryOption {
  value: ChemicalCategory;
  label: string;
}

export interface ChemicalsListView {
  texts: typeof uk.chemicals;
  nameMaxLength: number;
  categories: readonly CategoryOption[];
  /** Рядки у вибраному порядку. */
  rows: readonly ChemicalRow[];
  /** Що стоїть на місці таблиці; `null` — нічого, бо є лише помилка завантаження. */
  content: "table" | "loading" | "offline" | "empty" | null;
  loadError: string | null;
  /** Сервер відмовився зберегти додану позицію. */
  addError: string | null;
  /** Вигляд таблиці, що діє зараз: без стовпця категорії сортування — за статусом. */
  settings: ListSettings;
}

const collator = new Intl.Collator("uk");

const byCategory = (a: ChemicalItem, b: ChemicalItem): number =>
  CHEMICAL_CATEGORIES.indexOf(a.category) - CHEMICAL_CATEGORIES.indexOf(b.category);

/** «Терміново» зверху: у `STATUSES` порядок зворотний. */
const byStatus = (a: ChemicalItem, b: ChemicalItem): number =>
  STATUSES.indexOf(b.status) - STATUSES.indexOf(a.status);

/** Екран «Побутова хімія»: таблиця позицій, її вигляд і швидке додавання. */
export class ChemicalsListViewModel extends ViewModel<ChemicalsListView> {
  private readonly store: ChemicalsStore;
  private readonly settingsStore: ListSettingsStore;
  private readonly connectivity: ConnectivitySource;

  constructor(
    store: ChemicalsStore,
    settingsStore: ListSettingsStore,
    connectivity: ConnectivitySource,
  ) {
    super([store.state, settingsStore.state, connectivity]);
    this.store = store;
    this.settingsStore = settingsStore;
    this.connectivity = connectivity;
  }

  protected createView(): ChemicalsListView {
    const { items, loading, awaitingServer, loadFailed, rejectedName } =
      this.store.state.getState();
    const { showCategory, sortBy } = this.settingsStore.state.getState();
    const settings: ListSettings = { showCategory, sortBy: showCategory ? sortBy : "status" };
    // Без мережі відповіді сервера не буде: замість лоадера чи помилки — пояснення.
    const { online } = this.connectivity.getState();
    const failed = loadFailed && online;
    const offline = !online && (awaitingServer || loadFailed);
    return {
      texts: uk.chemicals,
      nameMaxLength: ITEM_NAME_MAX_LENGTH,
      categories: CHEMICAL_CATEGORIES.map((value): CategoryOption => ({
        value,
        label: uk.chemicals.categories[value],
      })),
      rows: this.sort(items, settings.sortBy).map(
        ({ id, name, status, category }): ChemicalRow => ({
          id,
          name,
          status,
          statusLabel: uk.statuses[status],
          categoryLabel: uk.chemicals.categories[category],
        }),
      ),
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
      settings,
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

  readonly retry = (): void => {
    this.store.retry();
  };

  readonly changeSettings = (changes: Partial<ListSettings>): void => {
    this.settingsStore.update(changes);
  };

  /** За статусом («терміново» зверху) чи за категорією, далі за статусом; однакові — за назвою. */
  private sort(items: readonly ChemicalItem[], sortBy: ListSettings["sortBy"]): ChemicalItem[] {
    return items.toSorted(
      (a, b): number =>
        (sortBy === "category" && byCategory(a, b)) ||
        byStatus(a, b) ||
        collator.compare(a.name, b.name),
    );
  }
}
