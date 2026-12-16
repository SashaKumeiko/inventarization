import { useMatches } from "react-router";
import { BOTTOM_NAV_ROUTE_ID } from "../../paths.ts";

export interface RootLayoutViewModel {
  hasBottomNav: boolean;
}

export function useRootLayoutViewModel(): RootLayoutViewModel {
  const matches = useMatches();
  return { hasBottomNav: matches.some((match) => match.id === BOTTOM_NAV_ROUTE_ID) };
}
