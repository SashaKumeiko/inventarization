import type { DataRouter } from "react-router";
import { RouterProvider } from "react-router";
import {
  type ViewModelContainer,
  ViewModelContainerContext,
} from "../shared/viewmodel/ViewModelContainer.ts";

interface AppProps {
  router: DataRouter;
  container: ViewModelContainer;
}

/** Корінь дерева: контейнер viewmodels для `useViewModel` і роутер з кореня композиції (ADR-028). */
export function App({ router, container }: AppProps): React.JSX.Element {
  return (
    <ViewModelContainerContext value={container}>
      <RouterProvider router={router} />
    </ViewModelContainerContext>
  );
}
