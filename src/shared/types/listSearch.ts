/** Рядок, серед яких шукає пошук у шапці списку (REQ-UX-09). */
export interface SearchRow {
  id: string;
  name: string;
}

/** Пошук у шапці списку (REQ-UX-09): готовий для компонента знімок. */
export interface ListSearchView {
  expanded: boolean;
  query: string;
  /** Id рядків-збігів у порядку таблиці. */
  matchIds: readonly string[];
  /** Рядок, до якого прокручено список; `null` — збігів немає. */
  currentId: string | null;
  /** «2 з 5»; лише коли збігів два або більше — тоді ж і кнопки ↑↓. */
  counter: string | null;
  /** Запит є, а збігів немає: «Нічого не знайдено». */
  noMatches: boolean;
}

/** Дії пошуку, які компонент викликає в обробниках. */
export interface ListSearchActions {
  open: () => void;
  change: (query: string) => void;
  next: () => void;
  previous: () => void;
  close: () => void;
  /** Поле втратило фокус: згортається, лише коли запит порожній. */
  blur: () => void;
}
