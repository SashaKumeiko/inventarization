import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { hasBottomNav } from "../../registry/pages.ts";

/** Кореневий макет: стану немає, лише чисте обчислення з поточних маршрутів. */
export class RootLayoutViewModel extends ViewModel<null> {
  protected createView(): null {
    return null;
  }

  /**
   * Чи поточний екран — на сторінці з нижньою панеллю (ADR-030). Маршрути дає компонент
   * (`useMatches()`), бо React Router рендерить їх у transition (ADR-028).
   */
  hasBottomNav(matches: readonly { id: string }[]): boolean {
    return hasBottomNav(matches);
  }
}
