import { act, renderHook, type RenderHookResult } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { createStore, type StoreApi } from "zustand/vanilla";
import { useViewModel } from "../useViewModel.ts";
import { ViewModel } from "../ViewModel.ts";
import { provide, ViewModelContainer, ViewModelContainerContext } from "../ViewModelContainer.ts";

type CounterState = { value: number };
type CounterView = { result: number };

/** Лічильник: знімок — значення store, помножене на параметр екрана `factor`. */
function createCounter(): StoreApi<CounterState> {
  return createStore<CounterState>()((): CounterState => ({ value: 1 }));
}
type Counter = ReturnType<typeof createCounter>;

class CounterViewModel extends ViewModel<CounterView, [factor: number]> {
  private readonly counter: Counter;
  private readonly factor: number;

  constructor(counter: Counter, factor: number) {
    super([counter]);
    this.counter = counter;
    this.factor = factor;
  }

  protected createView(): CounterView {
    return { result: this.counter.getState().value * this.factor };
  }

  readonly increment = (): void => {
    this.counter.setState(({ value }): CounterState => ({ value: value + 1 }));
  };
}

class OtherViewModel extends ViewModel<null> {
  protected createView(): null {
    return null;
  }
}

function counterContainer(counter: Counter): ViewModelContainer {
  return new ViewModelContainer([
    provide(CounterViewModel, (factor): CounterViewModel => new CounterViewModel(counter, factor)),
  ]);
}

function renderCounter(
  counter: Counter,
  initialFactor: number,
): RenderHookResult<readonly [CounterView, CounterViewModel], { factor: number }> {
  const container = counterContainer(counter);
  return renderHook(
    ({ factor }): readonly [CounterView, CounterViewModel] =>
      useViewModel(CounterViewModel, factor),
    {
      initialProps: { factor: initialFactor },
      wrapper: ({ children }: { children: ReactNode }): React.JSX.Element => (
        <ViewModelContainerContext value={container}>{children}</ViewModelContainerContext>
      ),
    },
  );
}

// Перевіряє `tsc -b` (npm run build): неправильні параметри екрана не компілюються.
export function wrongParams(counter: Counter): unknown[] {
  return [
    provide(
      CounterViewModel,
      // @ts-expect-error фабрика має приймати параметр екрана `factor: number`
      (factor: string): CounterViewModel => new CounterViewModel(counter, Number(factor)),
    ),
    (): readonly [CounterView, CounterViewModel] =>
      // @ts-expect-error без параметра екрана
      useViewModel(CounterViewModel),
    (): readonly [CounterView, CounterViewModel] =>
      // @ts-expect-error параметр екрана іншого типу
      useViewModel(CounterViewModel, "2"),
  ];
}

describe("ViewModel", (): void => {
  it("getSnapshot повертає той самий об'єкт, поки стан джерела не змінився", (): void => {
    const counter = createCounter();
    const vm = new CounterViewModel(counter, 2);
    const first = vm.getSnapshot();

    expect(vm.getSnapshot()).toBe(first);
    // setState з тими самими полями дає новий об'єкт стану: знімок перераховується.
    counter.setState({ value: 1 });
    expect(vm.getSnapshot()).not.toBe(first);
    expect(vm.getSnapshot()).toEqual({ result: 2 });
  });

  it("subscribe повідомляє про зміни всіх джерел, відписка — припиняє", (): void => {
    const counter = createCounter();
    const vm = new CounterViewModel(counter, 2);
    let changes = 0;
    const unsubscribe = vm.subscribe((): void => {
      changes += 1;
    });

    vm.increment();
    unsubscribe();
    vm.increment();

    expect(changes).toBe(1);
  });
});

describe("ViewModelContainer", (): void => {
  it("кожен виклик create — новий екземпляр зареєстрованого класу з параметрами екрана", (): void => {
    const container = counterContainer(createCounter());

    const vm = container.create(CounterViewModel, [3]);

    expect(vm).toBeInstanceOf(CounterViewModel);
    expect(vm.getSnapshot()).toEqual({ result: 3 });
    expect(container.create(CounterViewModel, [3])).not.toBe(vm);
  });

  it("незареєстрований клас — помилка з назвою класу", (): void => {
    const container = new ViewModelContainer([]);

    expect((): OtherViewModel => container.create(OtherViewModel, [])).toThrow(/OtherViewModel/);
  });
});

describe("useViewModel", (): void => {
  it("тримає один екземпляр і перерендерює компонент при зміні стану store", (): void => {
    const { result, rerender } = renderCounter(createCounter(), 2);
    const [, vm] = result.current;

    act(vm.increment);
    rerender({ factor: 2 });

    expect(result.current[0]).toEqual({ result: 4 });
    expect(result.current[1]).toBe(vm);
  });

  it("нові параметри екрана — новий екземпляр", (): void => {
    const { result, rerender } = renderCounter(createCounter(), 2);
    const [, vm] = result.current;

    rerender({ factor: 5 });

    expect(result.current[1]).not.toBe(vm);
    expect(result.current[0]).toEqual({ result: 5 });
  });
});
