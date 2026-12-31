import { Outlet, useMatches } from "react-router";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { UpdatePrompt } from "../../pwa/index.ts";
import { RootLayoutViewModel } from "../viewmodels/RootLayoutViewModel.ts";

/** Кореневий макет над усіма маршрутами: підказка оновлення видна й на екранах без панелі. */
export function RootLayout(): React.JSX.Element {
  const [view, vm] = useViewModel(RootLayoutViewModel);
  const matches = useMatches();

  return (
    <>
      <Outlet />
      <UpdatePrompt aboveBottomNav={vm.hasBottomNav(view, matches)} />
    </>
  );
}
