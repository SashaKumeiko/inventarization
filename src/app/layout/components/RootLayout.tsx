import { Outlet } from "react-router";
import { UpdatePrompt } from "../../pwa/index.ts";
import { useRootLayoutViewModel } from "../viewmodels/useRootLayoutViewModel.ts";

/** Кореневий макет над усіма маршрутами: підказка оновлення видна й на екранах без панелі. */
export function RootLayout() {
  const { hasBottomNav } = useRootLayoutViewModel();

  return (
    <>
      <Outlet />
      <UpdatePrompt aboveBottomNav={hasBottomNav} />
    </>
  );
}
