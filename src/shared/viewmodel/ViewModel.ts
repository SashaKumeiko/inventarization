/** Джерело стану viewmodel: `state` store (знімки Zustand) підходить як є. */
export interface ViewSource {
  getState: () => unknown;
  subscribe: (onChange: () => void) => () => void;
}

/**
 * Базовий клас viewmodel екрана (ADR-028). Підклас передає в `super([...])` stores, від яких
 * залежить екран, і задає `createView()` — готовий для компонента знімок `View`. `Params` —
 * параметри екрана (наприклад, `itemId` з адреси), які компонент передає в
 * `useViewModel(XxxViewModel, ...params)`, а фабрика контейнера — останніми аргументами конструктора.
 *
 * `getSnapshot` повертає той самий об'єкт, поки стан жодного джерела не змінився: інакше
 * `useSyncExternalStore` бачив би новий знімок на кожному виклику й зациклював рендер. Zustand
 * дає новий об'єкт стану лише при зміні, тож порівнюються посилання на стани джерел.
 */
export abstract class ViewModel<View, Params extends readonly unknown[] = []> {
  /** Лише для типів: за ним `provide` і `useViewModel` перевіряють параметри екрана. */
  declare protected readonly params: Params;

  readonly #sources: readonly ViewSource[];

  readonly getSnapshot: () => View;

  /**
   * @param sources stores, стан яких читає `createView()`: кожен прочитаний store має бути тут,
   * інакше знімок не оновиться при його зміні. Без джерел знімок рахується один раз.
   */
  constructor(sources: readonly ViewSource[] = []) {
    this.#sources = sources;
    // Кеш у замиканні, а не в полі: поля viewmodel лишаються `readonly` (ADR-028).
    let last: { states: readonly unknown[]; view: View } | undefined;
    this.getSnapshot = (): View => {
      const states = this.#sources.map((source): unknown => source.getState());
      if (!last || states.some((state, index): boolean => state !== last?.states[index])) {
        last = { states, view: this.createView() };
      }
      return last.view;
    };
  }

  /** Знімок для компонента: дані вже обчислені й відформатовані. */
  protected abstract createView(): View;

  readonly subscribe = (onChange: () => void): (() => void) => {
    const unsubscribes = this.#sources.map((source): (() => void) => source.subscribe(onChange));
    return (): void => {
      for (const unsubscribe of unsubscribes) {
        unsubscribe();
      }
    };
  };
}

/** Будь-який viewmodel: обмеження для контейнера й `useViewModel`. */
export type AnyViewModel = ViewModel<unknown, readonly unknown[]>;

/** Параметри екрана класу viewmodel (`Params` з `ViewModel<View, Params>`). */
export type ViewModelParams<VM extends AnyViewModel> =
  VM extends ViewModel<unknown, infer Params> ? Params : never;
