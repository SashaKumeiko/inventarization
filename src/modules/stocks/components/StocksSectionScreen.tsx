import { Navigate, useParams } from "react-router";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { StocksSectionViewModel } from "../viewmodels/StocksSectionViewModel.ts";
import { StocksSection } from "./StocksSection.tsx";

/**
 * Екран розділу сторінки «Запаси» (ADR-040). Розділ — з адреси; без нього, з невідомим чи
 * прихованим — перехід на перший видимий. `key` закриває панелі й очищає форму разом зі зміною
 * розділу.
 */
export function StocksSectionScreen(): React.JSX.Element {
  const { section = "" } = useParams();
  const [view, vm] = useViewModel(StocksSectionViewModel, section);
  if (view.redirect !== null) {
    return <Navigate to={view.redirect} replace />;
  }
  return <StocksSection key={section} view={view} vm={vm} />;
}
