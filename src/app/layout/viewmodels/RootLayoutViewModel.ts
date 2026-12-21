import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { pageSections } from "../../registry/navigation.ts";
import { findPage } from "../../registry/pages.ts";
import type { AppModule, PageId } from "../../registry/types.ts";

/** Кореневий макет: стану немає, лише чисте обчислення з поточних маршрутів. */
export class RootLayoutViewModel extends ViewModel<null> {
  /** Сторінки з розділами: лише на них є нижня панель (ADR-033). */
  private readonly navPages: ReadonlySet<PageId>;

  constructor(modules: readonly AppModule[]) {
    super();
    this.navPages = new Set(pageSections(modules).keys());
  }

  protected createView(): null {
    return null;
  }

  /**
   * Чи поточний екран — на сторінці з нижньою панеллю (ADR-030, ADR-033). Маршрути дає компонент
   * (`useMatches()`), бо React Router рендерить їх у transition (ADR-028).
   */
  hasBottomNav(matches: readonly { id: string }[]): boolean {
    const page = findPage(matches);
    return page !== null && this.navPages.has(page);
  }
}
