import { use, useState, useSyncExternalStore } from "react";
import type { AnyViewModel, ViewModel, ViewModelParams } from "./ViewModel.ts";
import { type ViewModelClass, ViewModelContainerContext } from "./ViewModelContainer.ts";

function missingContainer(): never {
  throw new Error(
    "ViewModelContainerContext не задано: контейнер створює корінь композиції в app/ (ADR-028).",
  );
}

/** Екземпляр viewmodel і параметри екрана, з якими його створено. */
interface Current<VM extends AnyViewModel> {
  params: ViewModelParams<VM>;
  instance: VM;
}

function sameParams(a: readonly unknown[], b: readonly unknown[]): boolean {
  return a.length === b.length && a.every((param, index): boolean => Object.is(param, b[index]));
}

/**
 * Екземпляр viewmodel екрана (ADR-028): створюється з контейнера й живе, поки змонтований
 * компонент і не змінилися параметри екрана `params` (порівняння поелементне); нові параметри —
 * новий екземпляр. Повертає знімок `view` (новий лише при зміні стану stores) і сам viewmodel,
 * методи якого компонент викликає в обробниках.
 */
export function useViewModel<View, VM extends ViewModel<View, readonly unknown[]>>(
  viewModel: ViewModelClass<VM & ViewModel<View, readonly unknown[]>>,
  ...params: ViewModelParams<VM>
): readonly [View, VM] {
  const container = use(ViewModelContainerContext) ?? missingContainer();
  const [current, setCurrent] = useState((): Current<VM> => ({
    params,
    instance: container.create(viewModel, params),
  }));
  let { instance } = current;
  if (!sameParams(current.params, params)) {
    // Оновлення стану під час рендеру за зміною пропсів (як радить React): React одразу
    // перерендерить компонент з новим екземпляром, не показуючи старого.
    instance = container.create(viewModel, params);
    setCurrent({ params, instance });
  }
  const view = useSyncExternalStore(instance.subscribe, instance.getSnapshot);
  return [view, instance];
}
