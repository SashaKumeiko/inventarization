import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { BOTTOM_NAV_ROUTE_ID } from "../../paths.ts";

/** Кореневий макет: стану немає, лише чисте обчислення з поточних маршрутів. */
export class RootLayoutViewModel extends ViewModel<null> {
  protected createView(): null {
    return null;
  }

  /**
   * Чи є серед поточних маршрутів макет з нижньою панеллю. Маршрути дає компонент
   * (`useMatches()`), бо React Router рендерить їх у transition (ADR-028).
   */
  hasBottomNav(matches: readonly { id: string }[]): boolean {
    return matches.some((match): boolean => match.id === BOTTOM_NAV_ROUTE_ID);
  }
}
