import { Navigate, type RouteObject } from "react-router";
import { AppLayout } from "./layout/AppLayout.tsx";
import { appModules } from "./registry/appModules.ts";
import { collectRoutes } from "./registry/routes.ts";

/**
 * Дерево маршрутів: усі маршрути модулів вкладені в загальний макет.
 * Невідома адреса веде на головну, а не на технічну сторінку 404.
 */
export const appRoutes: RouteObject[] = [
  {
    Component: AppLayout,
    children: [...collectRoutes(appModules), { path: "*", element: <Navigate to="/" replace /> }],
  },
];
