import { Navigate, type RouteObject } from "react-router";
import { AccessGate } from "../access/index.ts";
import { ErrorScreen } from "../error/index.ts";
import { AppLayout, RootLayout } from "../layout/index.ts";
import { BOTTOM_NAV_ROUTE_ID, SETTINGS_PATH, START_PATH } from "../paths.ts";
import type { AccessLevel, AppModule, ModuleRoute } from "../registry/types.ts";
import { SettingsScreen } from "../settings/index.ts";

/**
 * Дерево маршрутів (ADR-018): кореневий макет з підказкою оновлення; під ним маршрути `modules`
 * за рівнями доступу. Екрани учасника — у макеті з нижньою панеллю, решта — без неї.
 * `/` і невідома адреса ведуть на стартову сторінку. Помилку рендеру будь-якого екрана показує
 * український `ErrorScreen` замість сторінки React Router.
 */
export function createAppRoutes(modules: readonly AppModule[]): RouteObject[] {
  const moduleRoutes = (access: AccessLevel): RouteObject[] =>
    modules
      .flatMap((module): ModuleRoute[] => module.routes)
      .filter((route): boolean => route.access === access);

  return [
    {
      Component: RootLayout,
      ErrorBoundary: ErrorScreen,
      children: [
        { index: true, element: <Navigate to={START_PATH} replace /> },
        { element: <AccessGate access="public" />, children: moduleRoutes("public") },
        { element: <AccessGate access="signedIn" />, children: moduleRoutes("signedIn") },
        {
          element: <AccessGate access="member" />,
          children: [
            {
              id: BOTTOM_NAV_ROUTE_ID,
              Component: AppLayout,
              children: [
                ...moduleRoutes("member"),
                { path: SETTINGS_PATH, Component: SettingsScreen },
              ],
            },
          ],
        },
        { path: "*", element: <Navigate to={START_PATH} replace /> },
      ],
    },
  ];
}
