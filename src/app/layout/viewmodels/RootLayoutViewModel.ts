import type { CatalogStore } from "../../../modules/catalog/index.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { pageSections } from "../../registry/navigation.ts";
import { findPage } from "../../registry/pages.ts";
import type { AppModule, PageId } from "../../registry/types.ts";

export interface RootLayoutView {
  /** Сторінки з розділами: лише на них є нижня панель (ADR-033). */
  navPages: ReadonlySet<PageId>;
}

/** Кореневий макет: чи стоїть підказка оновлення над нижньою панеллю. */
export class RootLayoutViewModel extends ViewModel<RootLayoutView> {
  private readonly modules: readonly AppModule[];
  private readonly catalog: CatalogStore["state"];

  constructor(modules: readonly AppModule[], catalog: CatalogStore["state"]) {
    super([catalog]);
    this.modules = modules;
    this.catalog = catalog;
  }

  protected createView(): RootLayoutView {
    return {
      navPages: new Set(pageSections(this.modules, this.catalog.getState().sections).keys()),
    };
  }

  /**
   * Чи поточний екран — на сторінці з нижньою панеллю (ADR-030, ADR-033). Маршрути дає компонент
   * (`useMatches()`), бо React Router рендерить їх у transition (ADR-028), а сторінки — знімок.
   */
  hasBottomNav({ navPages }: RootLayoutView, matches: readonly { id: string }[]): boolean {
    const page = findPage(matches);
    return page !== null && navPages.has(page);
  }
}
