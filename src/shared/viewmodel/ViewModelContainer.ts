import { createContext } from "react";
import type { AnyViewModel, ViewModelParams } from "./ViewModel.ts";

/** Клас viewmodel як ключ контейнера; залежності конструктора контейнер не знає. */
export type ViewModelClass<VM extends AnyViewModel> = abstract new (...args: never[]) => VM;

/** Як створити екземпляр класу viewmodel; пару задає `provide`, тож типи збігаються. */
interface ViewModelProvider {
  readonly viewModel: ViewModelClass<AnyViewModel>;
  // Метод, а не поле-функція: параметри методу TypeScript порівнює бівариантно, тож сюди
  // підходить фабрика з точними параметрами класу без приведення типів.
  create(params: readonly unknown[]): AnyViewModel;
}

/**
 * Реєстрація класу viewmodel: фабрика отримує параметри екрана (`Params` класу) і має повернути
 * екземпляр саме цього класу. Інші параметри фабрики чи інший клас не скомпілюються.
 */
export function provide<VM extends AnyViewModel>(
  viewModel: ViewModelClass<VM>,
  create: (...params: ViewModelParams<VM>) => VM,
): ViewModelProvider {
  return { viewModel, create: (params: ViewModelParams<VM>): VM => create(...params) };
}

/**
 * Контейнер залежностей viewmodels (ADR-028). Корінь композиції в `app/` реєструє для кожного
 * класу фабрику з уже створеними stores і роутером, а `useViewModel` створює екземпляр за класом.
 */
export class ViewModelContainer {
  private readonly providers: ReadonlyMap<ViewModelClass<AnyViewModel>, ViewModelProvider>;

  constructor(providers: readonly ViewModelProvider[]) {
    this.providers = new Map(
      providers.map((provider): [ViewModelClass<AnyViewModel>, ViewModelProvider] => [
        provider.viewModel,
        provider,
      ]),
    );
  }

  /** Новий екземпляр `viewModel`; клас без реєстрації — помилка кореня композиції. */
  create<VM extends AnyViewModel>(viewModel: ViewModelClass<VM>, params: ViewModelParams<VM>): VM {
    const instance = this.providers.get(viewModel)?.create(params);
    // Перевірка під час роботи замість приведення типу: Map не пов'язує тип ключа з типом значення.
    if (!(instance instanceof viewModel)) {
      throw new Error(
        `${viewModel.name} не зареєстровано в контейнері viewmodels (app/composition).`,
      );
    }
    return instance;
  }
}

/** Контейнер, який `app/` передає через `<ViewModelContainerContext value>`. */
export const ViewModelContainerContext = createContext<ViewModelContainer | null>(null);
