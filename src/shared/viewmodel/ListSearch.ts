import { createStore, type StoreApi } from "zustand/vanilla";
import { uk } from "../i18n/uk.ts";
import type { ListSearchActions, ListSearchView, SearchRow } from "../types/listSearch.ts";
import { findMatches } from "../utils/findMatches.ts";

interface ListSearchState {
  expanded: boolean;
  query: string;
  /** Поточний збіг: лишається тим самим рядком, поки той підходить під запит. */
  currentId: string | null;
}

const initialState: ListSearchState = { expanded: false, query: "", currentId: null };

/**
 * Пошук за назвою в шапці списку (REQ-UX-09) — частина viewmodel екрана (ADR-028, доповнення
 * CHEM-13): список не звужується, а прокручується до поточного збігу. Viewmodel передає `state`
 * у `super([...])`, рахує `view(rows)` у своєму `createView()`, а компоненту віддає лише `actions`.
 * `rows` — видимі рядки в порядку таблиці. Стан живе, поки живе viewmodel, тож новий екран —
 * порожній пошук.
 */
export class ListSearch {
  readonly #store: StoreApi<ListSearchState>;
  readonly #rows: () => readonly SearchRow[];
  readonly state: Pick<StoreApi<ListSearchState>, "getState" | "subscribe">;
  /** Обробники для компонента. */
  readonly actions: ListSearchActions;

  constructor(rows: () => readonly SearchRow[]) {
    this.#store = createStore<ListSearchState>()((): ListSearchState => initialState);
    this.#rows = rows;
    this.state = this.#store;
    this.actions = {
      open: (): void => this.#store.setState({ expanded: true }),
      change: this.#change,
      next: (): void => this.#step(1),
      previous: (): void => this.#step(-1),
      close: this.#close,
      blur: (): void => {
        // Із запитом поле лишається розгорнутим і після того, як сховалася клавіатура.
        if (this.#store.getState().query.trim() === "") this.#close();
      },
    };
  }

  /** Знімок пошуку над рядками `rows` у порядку таблиці — для `createView()` viewmodel. */
  view(rows: readonly SearchRow[]): ListSearchView {
    const { expanded, query, currentId } = this.#store.getState();
    const matchIds = findMatches(rows, query);
    const current = currentId !== null && matchIds.includes(currentId) ? currentId : matchIds[0];
    return {
      expanded,
      query,
      matchIds,
      currentId: current ?? null,
      counter:
        current !== undefined && matchIds.length > 1
          ? uk.search.counter(matchIds.indexOf(current) + 1, matchIds.length)
          : null,
      noMatches: query.trim() !== "" && matchIds.length === 0,
    };
  }

  /**
   * Новий запит закріплює поточним перший збіг: коли дані зміняться й перед ним стане інший
   * збіг, список не перескочить (без закріплення `view` узяв би новий перший).
   */
  readonly #change = (query: string): void => {
    this.#store.setState({ query, currentId: findMatches(this.#rows(), query)[0] ?? null });
  };

  /** Очищає запит, знімає підсвітку й згортає поле. */
  readonly #close = (): void => {
    this.#store.setState(initialState);
  };

  /** Перемикає поточний збіг по колу: після останнього — перший. */
  #step(offset: 1 | -1): void {
    const { matchIds, currentId } = this.view(this.#rows());
    if (currentId === null || matchIds.length < 2) return;
    const index = matchIds.indexOf(currentId) + offset;
    this.#store.setState({ currentId: matchIds.at(index % matchIds.length) ?? null });
  }
}
