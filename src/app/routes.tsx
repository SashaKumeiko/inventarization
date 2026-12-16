import { Navigate, type RouteObject } from "react-router";
import { AccessGate } from "./access/components/AccessGate.tsx";
import { ErrorScreen } from "./error/components/ErrorScreen.tsx";
import { AppLayout } from "./layout/components/AppLayout.tsx";
import { RootLayout } from "./layout/components/RootLayout.tsx";
import { BOTTOM_NAV_ROUTE_ID, SETTINGS_PATH, START_PATH } from "./paths.ts";
import { appModules } from "./registry/appModules.ts";
import type { AccessLevel } from "./registry/types.ts";
import { SettingsScreen } from "./settings/components/SettingsScreen.tsx";

function moduleRoutes(access: AccessLevel): RouteObject[] {
  return appModules.flatMap((module) => module.routes).filter((route) => route.access === access);
}

/**
 * Дерево маршрутів (ADR-018): кореневий макет з підказкою оновлення; під ним маршрути за
 * рівнями доступу. Екрани учасника — у макеті з нижньою панеллю, решта — без неї.
 * `/` і невідома адреса ведуть на стартову сторінку. Помилку рендеру будь-якого екрана показує
 * український `ErrorScreen` замість сторінки React Router.
 */
export const appRoutes: RouteObject[] = [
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
