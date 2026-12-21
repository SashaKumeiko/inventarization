import { Column, SortDirection } from "../../../shared/consts/tableSort.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { ListSearchActions } from "../../../shared/types/listSearch.ts";
import { byName } from "../../../shared/utils/compareItems.ts";
import { ListSearch } from "../../../shared/viewmodel/ListSearch.ts";
import { ViewModel, type ViewSource } from "../../../shared/viewmodel/ViewModel.ts";
import { BELONGING_CATEGORIES } from "../consts/categories.ts";
import { BELONGING_CATEGORY_TONES } from "../consts/categoryTones.ts";
import { BELONGINGS_START_PATH } from "../consts/paths.ts";
import { BELONGING_SECTIONS } from "../consts/sections.ts";
import type { Belonging } from "../entities/belonging.ts";
import type { BelongingsListSettingsStore } from "../stores/BelongingsListSettingsStore.ts";
import type { BelongingsStore } from "../stores/BelongingsStore.ts";
import type { BelongingsSortColumn, BelongingsSortSettings } from "../types/listSettings.ts";
import type { BelongingRow, BelongingsSectionView } from "../types/sectionView.ts";
import type { BelongingSection } from "../types/sections.ts";

interface Connectivity extends ViewSource {
  getState: () => { online: boolean };
}

/** Розділ, на який веде адреса без розділу чи з невідомим. */
const FIRST_SECTION = BELONGING_SECTIONS[0];

/**
 * Екран розділу сторінки «Речі» (BEL-02): речі одного розділу зі спільного store, сортування
 * заголовками стовпців (назва, категорія) і пошук за назвою в шапці (REQ-BEL-04). Розділ —
 * параметр адреси: новий розділ — новий екземпляр, тож пошук починається спочатку.
 */
export class BelongingsSectionViewModel extends ViewModel<
  BelongingsSectionView,
  [section: string | undefined]
> {
  private readonly store: Pick<BelongingsStore, "state" | "retry">;
  private readonly settings: Pick<BelongingsListSettingsStore, "state" | "update">;
  private readonly connectivity: Connectivity;
  /** Розділ з адреси; `null` — адреса без розділу чи з невідомим. */
  private readonly section: BelongingSection | null;
  private readonly listSearch: ListSearch;
  /** Дії пошуку для компонента. */
  readonly search: ListSearchActions;

  constructor(
    store: Pick<BelongingsStore, "state" | "retry">,
    settings: Pick<BelongingsListSettingsStore, "state" | "update">,
    connectivity: Connectivity,
    section: string | undefined,
  ) {
    const search = new ListSearch((): readonly BelongingRow[] => this.getSnapshot().rows);
    super([store.state, settings.state, connectivity, search.state]);
    this.store = store;
    this.settings = settings;
    this.connectivity = connectivity;
    this.section = BELONGING_SECTIONS.find((known): boolean => known === section) ?? null;
    this.listSearch = search;
    this.search = search.actions;
  }

  protected createView(): BelongingsSectionView {
    const section = this.section ?? FIRST_SECTION;
    const { items, loading, awaitingServer, loadFailed } = this.store.state.getState();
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
      },
      rows,
      content,
      search: content === "table" ? this.listSearch.view(rows) : null,
      loadError: failed ? uk.belongings.loadFailed : null,
      sortBy: sort.sortBy,
      sortDirection: sort.sortDirection,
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
    const categories: readonly string[] = BELONGING_CATEGORIES[section];
    const byCategory = (a: Belonging, b: Belonging): number =>
      categories.indexOf(a.category) - categories.indexOf(b.category);
    const selected = sortBy === Column.Category ? byCategory : byName;
    const sign = sortDirection === SortDirection.Descending ? -1 : 1;
    return (a, b): number => sign * selected(a, b) || byName(a, b);
  }
}
