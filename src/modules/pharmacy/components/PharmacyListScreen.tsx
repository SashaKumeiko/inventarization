import { InventoryListScreen } from "../../../shared/inventory/index.ts";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { PharmacyListViewModel } from "../viewmodels/PharmacyListViewModel.ts";

export function PharmacyListScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(PharmacyListViewModel);
  return <InventoryListScreen view={view} actions={vm} defaultCategory="pain" />;
}
