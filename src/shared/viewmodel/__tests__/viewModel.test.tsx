import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { createStore } from "zustand/vanilla";
import { useViewModel } from "../useViewModel.ts";
import { ViewModel } from "../ViewModel.ts";
import { provide, ViewModelContainer, ViewModelContainerContext } from "../ViewModelContainer.ts";

/** Лічильник: знімок — значення store, помножене на параметр екрана `factor`. */
function createCounter() {
  return createStore<{ value: number }>()(() => ({ value: 1 }));
}
type Counter = ReturnType<typeof createCounter>;

class CounterViewModel extends ViewModel<{ result: number }, [factor: number]> {
  private readonly counter: Counter;
  private readonly factor: number;

  constructor(counter: Counter, factor: number) {
    super([counter]);
    this.counter = counter;
    this.factor = factor;
  }

  protected createView() {
    return { result: this.counter.getState().value * this.factor };
  }

  readonly increment = () => {
    this.counter.setState(({ value }) => ({ value: value + 1 }));
  };
}

class OtherViewModel extends ViewModel<null> {
  protected createView(): null {
    return null;
  }
}

function counterContainer(counter: Counter) {
  return new ViewModelContainer([
    provide(CounterViewModel, (factor) => new CounterViewModel(counter, factor)),
  ]);
}

function renderCounter(counter: Counter, initialFactor: number) {
  const container = counterContainer(counter);
  return renderHook(({ factor }) => useViewModel(CounterViewModel, factor), {
    initialProps: { factor: initialFactor },
    wrapper: ({ children }: { children: ReactNode }) => (
      <ViewModelContainerContext value={container}>{children}</ViewModelContainerContext>
    ),
  });
}

// Перевіряє `tsc -b` (npm run build): неправильні параметри екрана не компілюються.
export function wrongParams(counter: Counter) {
  return [
    // @ts-expect-error фабрика має приймати параметр екрана `factor: number`
    provide(CounterViewModel, (factor: string) => new CounterViewModel(counter, Number(factor))),
    // @ts-expect-error без параметра екрана
    () => useViewModel(CounterViewModel),
    // @ts-expect-error параметр екрана іншого типу
    () => useViewModel(CounterViewModel, "2"),
  ];
}

describe("ViewModel", () => {
  it("getSnapshot повертає той самий об'єкт, поки стан джерела не змінився", () => {
    const counter = createCounter();
    const vm = new CounterViewModel(counter, 2);
    const first = vm.getSnapshot();

    expect(vm.getSnapshot()).toBe(first);
    // setState з тими самими полями дає новий об'єкт стану: знімок перераховується.
    counter.setState({ value: 1 });
    expect(vm.getSnapshot()).not.toBe(first);
    expect(vm.getSnapshot()).toEqual({ result: 2 });
  });

  it("subscribe повідомляє про зміни всіх джерел, відписка — припиняє", () => {
    const counter = createCounter();
    const vm = new CounterViewModel(counter, 2);
    let changes = 0;
    const unsubscribe = vm.subscribe(() => {
      changes += 1;
    });

    vm.increment();
    unsubscribe();
    vm.increment();

    expect(changes).toBe(1);
  });
});

describe("ViewModelContainer", () => {
  it("кожен виклик create — новий екземпляр зареєстрованого класу з параметрами екрана", () => {
    const container = counterContainer(createCounter());

    const vm = container.create(CounterViewModel, [3]);

    expect(vm).toBeInstanceOf(CounterViewModel);
    expect(vm.getSnapshot()).toEqual({ result: 3 });
    expect(container.create(CounterViewModel, [3])).not.toBe(vm);
  });

  it("незареєстрований клас — помилка з назвою класу", () => {
    const container = new ViewModelContainer([]);

    expect(() => container.create(OtherViewModel, [])).toThrow(/OtherViewModel/);
  });
});

describe("useViewModel", () => {
  it("тримає один екземпляр і перерендерює компонент при зміні стану store", () => {
    const { result, rerender } = renderCounter(createCounter(), 2);
    const [, vm] = result.current;

    act(vm.increment);
    rerender({ factor: 2 });

    expect(result.current[0]).toEqual({ result: 4 });
    expect(result.current[1]).toBe(vm);
  });

  it("нові параметри екрана — новий екземпляр", () => {
    const { result, rerender } = renderCounter(createCounter(), 2);
    const [, vm] = result.current;

    rerender({ factor: 5 });

    expect(result.current[1]).not.toBe(vm);
    expect(result.current[0]).toEqual({ result: 5 });
  });
});
