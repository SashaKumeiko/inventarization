import { InventoryListScreen } from "../../../shared/inventory/index.ts";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { ChemicalsListViewModel } from "../viewmodels/ChemicalsListViewModel.ts";

export function ChemicalsListScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(ChemicalsListViewModel);
  return <InventoryListScreen view={view} actions={vm} defaultCategory="laundry" />;
}

