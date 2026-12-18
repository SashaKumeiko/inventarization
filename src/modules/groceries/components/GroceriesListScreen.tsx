import { InventoryListScreen } from "../../../shared/inventory/index.ts";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { GroceriesListViewModel } from "../viewmodels/GroceriesListViewModel.ts";

export function GroceriesListScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(GroceriesListViewModel);
  return <InventoryListScreen view={view} actions={vm} defaultCategory="produce" />;
}
